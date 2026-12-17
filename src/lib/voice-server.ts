import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/* Voix naturelle (synthèse vocale et reconnaissance) via OpenAI.
   Clé OPENAI_API_KEY dans Vercel. Sans clé, l'appli garde les voix du téléphone.

   Pour éviter qu'on utilise notre synthèse vocale pour lire n'importe quoi, seuls les textes
   écrits par notre assistant (signés ici) peuvent être lus. */

export const VOICES = { homme: "ash", femme: "nova" } as const;
export type VoiceName = keyof typeof VOICES;

export function voiceEnabled() {
  return Boolean(process.env.OPENAI_API_KEY);
}

/* 17/12 (jury n°5) : une signature n'est valable que quelques minutes (2 min par défaut).
   Avant, un texte signé pouvait être relu en boucle, à l'infini, et vider le crédit de la voix. */
function mac(text: string, exp: string) {
  const key = process.env.OPENAI_API_KEY ?? "";
  return createHmac("sha256", `siteclic-voix:${key}`).update(`${exp}|${text}`).digest("base64url").slice(0, 32);
}

export function signVoice(text: string, seconds = 120) {
  if (!process.env.OPENAI_API_KEY) return "";
  const exp = Math.floor(Date.now() / 1000 + seconds).toString(36);
  return `${exp}.${mac(text, exp)}`;
}

export function checkVoice(text: string, sig: string) {
  if (!process.env.OPENAI_API_KEY) return false;
  const [exp, given = ""] = sig.split(".");
  const until = parseInt(exp ?? "", 36);
  if (!Number.isFinite(until) || until * 1000 < Date.now() || until * 1000 > Date.now() + 3_600_000) return false;
  const good = mac(text, exp);
  if (good.length !== given.length) return false;
  return timingSafeEqual(Buffer.from(good), Buffer.from(given));
}
