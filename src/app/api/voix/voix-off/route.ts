import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/* Voix off des vidéos SiteClic pour Instagram et TikTok (voix « Nova » par défaut, OpenAI).
   Réservé à l'équipe SiteClic : il faut le jeton secret, dont seule l'empreinte est écrite ici.
   Environ 0,3 centime pour 20 secondes de voix. */

export const maxDuration = 60;

const EMPREINTE = "7b2fd3f541353a322149d0ca4e77cbdc387a09ec4efb48b849f6d875ac543512";

const Body = z.object({
  text: z.string().trim().min(1).max(700),
  jeton: z.string().min(10).max(100),
  ton: z.string().max(400).optional(),
  voix: z.enum(["nova", "shimmer", "coral", "ash", "echo"]).default("nova"),
});

function jetonOk(jeton: string) {
  const a = Buffer.from(createHash("sha256").update(jeton).digest("hex"));
  const b = Buffer.from(EMPREINTE);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return new Response("voix-indisponible", { status: 503 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !jetonOk(parsed.data.jeton)) return new Response("refuse", { status: 403 });
  const { text, ton, voix } = parsed.data;

  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini-tts",
      voice: voix,
      input: text,
      instructions:
        ton ||
        "Parle en français de France, sans aucun accent étranger. Voix off de vidéo courte pour les réseaux sociaux : jeune femme, voix claire et souriante, énergique, rythme rapide et vivant, attaque forte sur la première phrase pour accrocher, articulation nette, pas de ton publicitaire forcé.",
      response_format: "mp3",
    }),
  });
  if (!res.ok || !res.body) {
    console.error("Voix off impossible", res.status, await res.text().catch(() => ""));
    return new Response("voix-erreur", { status: 502 });
  }
  return new Response(res.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
}
