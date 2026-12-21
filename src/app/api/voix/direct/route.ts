import { NextResponse } from "next/server";
import { z } from "zod";
import { assistantPrompt } from "@/lib/site/assistant";
import { upcomingLoad } from "@/lib/site/load";
import { getPublishedSite } from "@/lib/site/published";
import { bookingEnabled, parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";
import { isTeam } from "@/lib/team";
import { signVoice } from "@/lib/voice-server";
import { allowAll, DAY, HOUR, visitorKey } from "@/lib/rate";
import { gated } from "@/lib/supabase/admin";

/* Appel vocal « en direct » (comme une vraie conversation au téléphone) avec l'IA vocale d'OpenAI.
   Ce serveur prépare la conversation (consignes, infos du site, outil de réservation) et donne au téléphone
   une clé temporaire (1 minute pour se connecter). Le son va ensuite directement du téléphone à OpenAI :
   l'IA entend en continu, répond dès que la personne s'arrête, et peut être coupée comme un humain.
   Coût ≈ 10 centimes pour un appel de réservation d'une minute et demie ; appel limité à 3 minutes (≈ 22 centimes au pire).
   Compté comme une conversation. */

export const maxDuration = 30;

/** Modèle vocal en direct : le meilleur d'OpenAI (entend mieux, comprend mieux, se laisse mieux couper). Choisi le 10/12. */
const MODEL = "gpt-realtime-2.1";
/** Voix en direct : « marin » (femme, claire) et « cedar » (homme), les plus naturelles selon OpenAI. */
const LIVE_VOICES = { femme: "marin", homme: "cedar" } as const;

const Body = z.object({
  slug: z.string().max(120).optional(),
  siteId: z.string().uuid().optional(),
  conv: z.string().min(8).max(64),
  voice: z.enum(["homme", "femme"]).default("femme"),
  /** Langue du site choisie par le visiteur (sélecteur FR / EN / ES / DE / IT). */
  lang: z.enum(["fr", "en", "es", "de", "it"]).default("fr"),
});

const LANG_FULL = { fr: "français", en: "anglais", es: "espagnol", de: "allemand", it: "italien" } as const;

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ error: "voix-indisponible" }, { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalide" }, { status: 400 });
  const { slug, siteId, conv, voice, lang } = parsed.data;
  const supabase = await createClient();

  let content: SiteContent | null = null;
  let team = false;
  let liveSlug: string | null = null;
  if (siteId) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "connexion" }, { status: 401 });
    team = isTeam(user);
    const { data } = await supabase.from("sites").select("content").eq("id", siteId).maybeSingle();
    content = parseStoredContent(data?.content);
  } else if (slug) {
    const site = await getPublishedSite(slug);
    if (site?.available && (site.content.assistant?.enabled || bookingEnabled(site.content))) {
      content = site.content;
      liveSlug = slug;
    }
  }
  if (!content) return NextResponse.json({ error: "site" }, { status: 404 });

  const loading = liveSlug ? upcomingLoad(supabase, liveSlug).catch(() => []) : Promise.resolve([]);

  // Limites : même compteur que l'assistant (option payante du commerçant). Vérifiées EN MÊME TEMPS que la
  // préparation de la ligne chez OpenAI (gain ≈ 0,5 s) ; la clé n'est donnée que si les limites sont bonnes.
  const checking = (async (): Promise<NextResponse | null> => {
    if ((slug?.startsWith("exemple-") && process.env.NODE_ENV !== "production") || team) return null;
    const visitor = visitorKey(request, true);
    // Anti-abus (jury n°5) : 4 appels par heure et 10 par jour par visiteur, 30 appels par jour par site.
    // Protège le crédit de la voix de TOUS les commerçants : une seule personne ne peut plus l'épuiser.
    const who = visitorKey(request);
    if (!(await allowAll([[`direct:${who}`, 4, HOUR], [`direct-jour:${who}`, 10, DAY], [`direct-site:${liveSlug ?? siteId}`, 30, DAY]]))) {
      return NextResponse.json({ error: "limite" }, { status: 429 });
    }
    if (liveSlug) {
      const { data: state, error } = await gated(supabase).rpc("assistant_conv", { p_slug: liveSlug, p_conv: conv, p_visitor: visitor, p_kind: "voix" });
      const missing = error && /assistant_conv|PGRST202|42883/.test(`${error.code} ${error.message}`);
      if (!missing && (error || state === "off" || state === "quota")) return NextResponse.json({ error: "option", fallback: true }, { status: 402 });
      if (!missing && state !== "ok") return NextResponse.json({ error: "limite" }, { status: 429 });
    } else {
      const { data: ok, error } = await gated(supabase).rpc("assistant_hit", { p_slug: `voix:owner:${siteId}`, p_visitor: visitor });
      if (!error && ok === false) return NextResponse.json({ error: "limite" }, { status: 429 });
    }
    return null;
  })();

  const { system, now, booking } = assistantPrompt(content, await loading, true, "live", lang);
  const tools = booking ? [{
    type: "function",
    name: "reserver",
    description: "Enregistre la réservation, seulement après que le visiteur a confirmé le récapitulatif.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nom du client" },
        phone: { type: "string", description: "Numéro de téléphone, chiffres seulement" },
        day: { type: "string", description: "Date au format AAAA-MM-JJ" },
        time: { type: "string", description: "Heure au format HH:MM (24 h)" },
        people: { type: "integer", description: "Nombre de personnes" },
        message: { type: "string", description: "Précision éventuelle (terrasse, allergie, anniversaire…), sinon vide" },
        table: { type: "string", description: "Table choisie sur le plan de salle (ex. T3), sinon vide" },
      },
      required: ["name", "phone", "day", "time", "people"],
    },
  }] : [];

  const resP = fetch("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      expires_after: { anchor: "created_at", seconds: 60 },
      session: {
        type: "realtime",
        model: MODEL,
        instructions: `${system}\n\n${now}`,
        output_modalities: ["audio"],
        // Réponses courtes (une ou deux phrases) : plus rapide et moins cher.
        max_output_tokens: 600,
        tools,
        tool_choice: "auto",
        audio: {
          input: {
            // Téléphone tenu à la main ou posé (haut-parleur) : filtre adapté à une voix un peu éloignée.
            noise_reduction: { type: "far_field" },
            // Texte affiché à l'écran : on donne le contexte pour qu'il écrive juste (nom de la maison, plats, réservation).
            transcription: {
              model: "gpt-4o-transcribe",
              language: lang,
              prompt: `Appel au restaurant « ${content.brand.name} » : réservation, date, heure, nombre de personnes, nom, numéro de téléphone, s'il vous plaît, merci.${content.offer.categories.flatMap((cat) => cat.items.map((i) => i.name)).slice(0, 25).join(", ").replace(/^/, " Carte : ")}`.slice(0, 800),
            },
            // Fin de phrase = 0,5 s de silence : réponse rapide et régulière (l'ancien réglage « intelligent »
            // attendait parfois jusqu'à 2 s). Seuil un peu bas : entend aussi une voix faible du premier coup.
            turn_detection: { type: "server_vad", threshold: 0.4, prefix_padding_ms: 300, silence_duration_ms: 500, create_response: true, interrupt_response: true },
          },
          output: { voice: LIVE_VOICES[voice] },
        },
      },
    }),
  });
  const [blocked, res] = await Promise.all([checking, resP]);
  if (blocked) return blocked;
  if (!res.ok) {
    console.error("Appel en direct impossible", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "direct-indisponible" }, { status: 502 });
  }
  const data = (await res.json().catch(() => ({}))) as { value?: string };
  if (!data.value) return NextResponse.json({ error: "direct-indisponible" }, { status: 502 });
  // Jeton qui autorise la réservation de cet appel (et seulement pour ce site).
  const where = liveSlug ? `slug:${liveSlug}` : `site:${siteId}`;
  return NextResponse.json(
    {
      secret: data.value, model: MODEL, book: signVoice(`reserver|${where}|${conv}`, 300),
      greet: `Parle uniquement en ${LANG_FULL[lang]}. Décroche d'une voix souriante et vive : salue, dis le nom « ${content.brand.name} » et demande comment tu peux aider, en une phrase.`,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
