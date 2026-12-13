import { rangesLabel, rangesOn } from "./open-now";
import type { SiteContent } from "./schema";

/* Vérifications avant d'enregistrer une réservation prise par l'assistant :
   le restaurant est-il ouvert ce jour-là à cette heure-là ? (sinon l'assistant propose un autre créneau) */

const DAY_FR = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

/** null = c'est bon (ou horaires illisibles) ; sinon, l'explication à donner au client. */
export function openingProblem(c: SiteContent, day: string, time: string, forVisitor = false): string | null {
  const msg = openingProblemText(c, day, time);
  if (!msg || !forVisitor) return msg;
  // Même explication, mais écrite pour le client qui remplit le formulaire du site.
  return msg
    .replace("Propose un autre jour.", "Choisissez un autre jour.")
    .replace("Propose cette heure ou une autre.", "Choisissez cette heure ou une autre.")
    .replace("Propose une heure dans ces horaires.", "Choisissez une heure dans ces horaires.");
}

function openingProblemText(c: SiteContent, day: string, time: string): string | null {
  const r = rangesOn(c.hours, c.specialHours, day);
  if (!r) return null;
  const [h, m] = time.split(":").map(Number);
  const min = h * 60 + (m || 0);
  const name = DAY_FR[new Date(`${day}T12:00:00Z`).getUTCDay()];
  if (!r.length) return `Nous sommes fermés le ${name} ${day.slice(8, 10).replace(/^0/, "")}. Propose un autre jour.`;
  // On accepte jusqu'à 30 minutes avant la fermeture d'un service.
  if (r.some(([a, b]) => min >= a && min <= b - 30)) return null;
  const late = r.find(([, b]) => min > b - 30 && min < b);
  const hh = (x: number) => `${Math.floor(x / 60) % 24}h${x % 60 ? String(x % 60).padStart(2, "0") : ""}`;
  if (late) return `À ${hh(min)} c'est trop tard : la dernière réservation de ce service est à ${hh(late[1] - 30)}. Propose cette heure ou une autre.`;
  return `À ${hh(min)} nous sommes fermés ce ${name}. Nos horaires ce jour-là : ${rangesLabel(r)}. Propose une heure dans ces horaires.`;
}

/** Ouverture des 8 prochains jours, écrite clairement pour l'assistant (ou null si horaires illisibles). */
export function openingAgenda(c: SiteContent, days: { iso: string; label: string }[]): string | null {
  const lines: string[] = [];
  for (const d of days) {
    const r = rangesOn(c.hours, c.specialHours, d.iso);
    if (!r) return null;
    lines.push(`${d.label} : ${rangesLabel(r)}`);
  }
  return lines.join(" ; ");
}
