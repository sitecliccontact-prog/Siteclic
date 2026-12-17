import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isTeam } from "@/lib/team";
import { allowAll, DAY, HOUR, visitorKey } from "@/lib/rate";
import { gated } from "@/lib/supabase/admin";
import { POST as askAssistant } from "@/app/api/assistant/route";

/* Transcrit ce que le visiteur a dit (bien plus fiable que la dictée du téléphone).
   Environ 0,05 centime pour 5 secondes. Limité par site et par visiteur, comme l'assistant.
   Appel vocal : si la conversation est envoyée avec l'audio, on enchaîne directement avec la réponse de l'assistant
   (un seul aller-retour depuis le téléphone). Le texte entendu part tout de suite (1re ligne), la réponse suit (2e ligne). */

export const maxDuration = 60;

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ error: "voix-indisponible" }, { status: 503 });
  const form = await request.formData().catch(() => null);
  const audio = form?.get("audio");
  const slug = String(form?.get("slug") ?? "");
  const siteId = String(form?.get("siteId") ?? "");
  if (!(audio instanceof Blob) || audio.size < 800 || audio.size > 4_000_000) return NextResponse.json({ text: "" });

  const supabase = await createClient();
  let team = false;
  if (siteId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
    team = isTeam(user);
  } else if (!/^[a-z0-9-]{1,60}$/.test(slug)) {
    return NextResponse.json({ error: "site" }, { status: 400 });
  }
  // Vérification des limites, faite en même temps que la transcription (gain de temps).
  const limit = (async (): Promise<Response | null> => {
    if (!slug.startsWith("exemple-") && !team) {
      const visitor = visitorKey(request, true);
      // Anti-abus (jury n°5) : 60 phrases écoutées par heure par visiteur, 2 000 par jour pour tout SiteClic.
      if (!(await allowAll([[`ecouter:${visitorKey(request)}`, 60, HOUR], ["ecouter:tous", 2000, DAY]]))) {
        return NextResponse.json({ error: "limite" }, { status: 429 });
      }
      if (siteId) {
        const { data: ok, error } = await gated(supabase).rpc("assistant_hit", { p_slug: `voix:owner:${siteId}`, p_visitor: visitor });
        if (!error && ok === false) return NextResponse.json({ error: "limite" }, { status: 429 });
      } else {
        // Compté dans la conversation (option payante du commerçant).
        const conv = String(form?.get("conv") ?? "");
        const { data: state, error } = await gated(supabase).rpc("assistant_conv", { p_slug: slug, p_conv: conv, p_visitor: visitor, p_kind: "voix" });
        const missing = error && /assistant_conv|PGRST202|42883/.test(`${error.code} ${error.message}`);
        if (!missing && (error || state === "off" || state === "quota")) return NextResponse.json({ error: "option", fallback: true }, { status: 402 });
        if (!missing && state !== "ok") return NextResponse.json({ error: "limite" }, { status: 429 });
      }
    }
    return null;
  })();

  const type = audio.type || "audio/webm";
  const ext = type.includes("mp4") || type.includes("m4a") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  const body = new FormData();
  body.append("file", new File([audio], `voix.${ext}`, { type }));
  // Modèle le plus précis (entend mieux avec un micro de téléphone moyen), toujours très bon marché.
  body.append("model", "gpt-4o-transcribe");
  body.append("language", "fr");
  body.append("prompt", "Conversation au téléphone avec un restaurant : réservation, date, heure, nombre de personnes, nom, numéro de téléphone.");
  const [res, blocked] = await Promise.all([
    fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body }),
    limit,
  ]);
  if (blocked) return blocked;
  if (!res.ok) {
    console.error("Transcription impossible", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "transcription" }, { status: 502 });
  }
  const data = (await res.json().catch(() => ({}))) as { text?: string };
  const text = (data.text ?? "").trim();

  const history = parseHistory(form?.get("messages"));
  if (!history || !text) return NextResponse.json({ text });

  // Appel vocal : on répond dans la foulée.
  const headers = new Headers(request.headers);
  headers.set("content-type", "application/json");
  headers.delete("content-length");
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      ctrl.enqueue(enc.encode(`${JSON.stringify({ text })}\n`));
      try {
        const answer = await askAssistant(new Request(request.url, {
          method: "POST",
          headers,
          body: JSON.stringify({
            slug: siteId ? undefined : slug, siteId: siteId || undefined, conv: String(form?.get("conv") ?? "") || undefined,
            voice: true, messages: [...history, { role: "user", text }].slice(-16),
          }),
        }));
        ctrl.enqueue(enc.encode(`${JSON.stringify(await answer.json().catch(() => ({})))}\n`));
      } catch (err) {
        console.error("Réponse vocale impossible", err);
        ctrl.enqueue(enc.encode(`${JSON.stringify({ error: "L'assistant ne répond pas pour le moment." })}\n`));
      }
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}

function parseHistory(raw: FormDataEntryValue | null | undefined) {
  if (typeof raw !== "string") return null;
  try {
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return null;
    return list
      .filter((m): m is { role: "user" | "assistant"; text: string } =>
        Boolean(m) && (m.role === "user" || m.role === "assistant") && typeof m.text === "string" && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 1200) }));
  } catch {
    return null;
  }
}
