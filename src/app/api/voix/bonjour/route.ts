import { NextResponse } from "next/server";
import { z } from "zod";
import { allowAll, HOUR, visitorKey } from "@/lib/rate";
import { signVoice, voiceEnabled } from "@/lib/voice-server";

/* Phrase d'accueil de l'appel (choisie ici pour pouvoir être lue avec la voix naturelle). Gratuit, sans IA. */

const Body = z.object({
  brand: z.string().trim().min(1).max(60),
  booking: z.boolean().default(true),
  /** Langue choisie pour l'appel : le bonjour est dit tout de suite dans cette langue. */
  lang: z.enum(["fr", "en", "es", "de", "it"]).default("fr"),
});

/** Bonjour dans les autres langues (le français a plusieurs phrases au choix, plus bas). */
const HELLO: Record<"en" | "es" | "de" | "it", (b: string, evening: boolean) => string> = {
  en: (b, e) => `${e ? "Good evening" : "Hello"}, ${b}, how can I help you?`,
  es: (b, e) => `${e ? "Buenas noches" : "Buenos días"}, ${b}, ¿en qué puedo ayudarle?`,
  de: (b, e) => `${e ? "Guten Abend" : "Guten Tag"}, ${b}, wie kann ich Ihnen helfen?`,
  it: (b, e) => `${e ? "Buonasera" : "Buongiorno"}, ${b}, come posso aiutarla?`,
};

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalide" }, { status: 400 });
  const { brand, booking, lang } = parsed.data;
  // Anti-abus : 30 bonjours par heure et par visiteur (sinon on garde la voix du téléphone).
  const ok = await allowAll([[`bonjour:${visitorKey(request)}`, 30, HOUR]]);
  const hour = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hour12: false, timeZone: "Europe/Paris" }).format(new Date()));
  const salut = hour >= 18 ? "Bonsoir" : "Bonjour";
  const list = booking
    ? [`${salut}, ${brand}, je vous écoute !`, `${brand}, ${salut.toLowerCase()} ! C'est pour une réservation ?`, `${salut} et bienvenue chez ${brand} ! Qu'est-ce que je peux faire pour vous ?`]
    : [`${salut}, ${brand}, je vous écoute !`, `${brand}, ${salut.toLowerCase()} ! Qu'est-ce que je peux faire pour vous ?`];
  const text = lang === "fr" ? list[Math.floor(Math.random() * list.length)] : HELLO[lang](brand, hour >= 18);
  // Petites phrases d'attente, dites si la réponse met plus de deux secondes (comme au téléphone).
  const fillers = ["Je regarde ça.", "Un instant, je vérifie.", "D'accord, je regarde.", "Très bien, une seconde."].map((t) => ({ text: t, sig: ok ? signVoice(t, 600) : "" }));
  // Valable 10 minutes : le bonjour est préparé avant l'appel, les petites phrases servent pendant l'appel (3 min max).
  return NextResponse.json({ text, sig: ok ? signVoice(text, 600) : "", voice: voiceEnabled() && ok, fillers });
}
