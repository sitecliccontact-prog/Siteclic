import { z } from "zod";
import { allowAll, DAY, HOUR, visitorKey } from "@/lib/rate";
import { checkVoice, VOICES } from "@/lib/voice-server";

/* Lit à voix haute une réponse de l'assistant, avec une voix naturelle et claire (MP3).
   Environ 0,2 centime pour une phrase de 10 secondes. */

export const maxDuration = 30;

const Body = z.object({
  text: z.string().trim().min(1).max(900),
  sig: z.string().max(64),
  voice: z.enum(["homme", "femme"]).default("femme"),
  /** Bonjour de l'appel en direct : même voix que l'IA en direct (marin / cedar), dans la langue choisie. */
  live: z.enum(["fr", "en", "es", "de", "it"]).optional(),
});

const LIVE_VOICES = { femme: "marin", homme: "cedar" } as const;
const LIVE_LANG = { fr: "français de France", en: "anglais", es: "espagnol", de: "allemand", it: "italien" } as const;

export async function POST(request: Request) {
  return speech(request, await request.json().catch(() => null));
}

/** Même chose en lien direct : le téléphone commence à jouer la voix dès les premiers morceaux reçus,
    au lieu d'attendre le fichier entier (réponse parlée beaucoup plus rapide). */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  return speech(request, { text: q.get("t") ?? "", sig: q.get("s") ?? "", voice: q.get("v") ?? undefined, live: q.get("l") ?? undefined });
}

async function speech(request: Request, input: unknown) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return new Response("voix-indisponible", { status: 503 });
  const parsed = Body.safeParse(input);
  if (!parsed.success || !checkVoice(parsed.data.text, parsed.data.sig)) return new Response("refuse", { status: 403 });
  // Anti-abus (jury n°5) : 80 phrases par heure et par visiteur, 3 000 par jour pour tout SiteClic.
  // Au-delà, le téléphone lit avec sa propre voix : rien ne casse, et le crédit de la voix est protégé.
  if (!(await allowAll([[`parler:${visitorKey(request)}`, 80, HOUR], ["parler:tous", 3000, DAY]]))) return new Response("limite", { status: 429 });
  const { text, voice, live } = parsed.data;

  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini-tts",
      voice: live ? LIVE_VOICES[voice] : VOICES[voice],
      input: text,
      instructions: live
        ? `Parle en ${LIVE_LANG[live]}, sans accent étranger. Tu décroches le téléphone d'un restaurant : voix souriante, vive et chaleureuse, débit naturel, articulation nette.`
        : voice === "femme"
        ? "Parle en français de France, sans accent étranger. Jeune femme à la voix claire, nette et lumineuse, souriante et dynamique. Débit vif et rythmé, comme une hôtesse efficace au téléphone : pas de lenteur, pas de pauses longues, pas de voix traînante ni molle. Articulation très nette, chaque mot bien détaché."
        : "Parle en français de France, sans accent étranger. Voix claire, naturelle et chaleureuse, comme une personne souriante à l'accueil d'un restaurant au téléphone. Débit vif et rythmé, sans lenteur ni pauses longues, articulation très nette.",
      response_format: "mp3",
    }),
  });
  if (!res.ok || !res.body) {
    console.error("Synthèse vocale impossible", res.status, await res.text().catch(() => ""));
    return new Response("voix-erreur", { status: 502 });
  }
  return new Response(res.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
}
