import { rangesLabel, rangesOn } from "./open-now";
import { closedOn } from "./schema";
import type { SiteContent } from "./schema";

/** Horaires d'un jour, en tenant compte d'une fermeture annoncée (congés) : fermé = aucune plage. */
function rangesFor(c: Pick<SiteContent, "hours" | "specialHours" | "notice">, day: string) {
  return closedOn(c, day) ? [] : rangesOn(c.hours, c.specialHours, day);
}

/* Vérifications avant d'enregistrer une réservation prise par l'assistant :
   le restaurant est-il ouvert ce jour-là à cette heure-là ? (sinon l'assistant propose un autre créneau) */

const DAY_FR = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

/** null = c'est bon (ou horaires illisibles) ; sinon, l'explication à donner au client. */
export function openingProblem(c: SiteContent, day: string, time: string): string | null {
  const r = rangesFor(c, day);
  const last = lastBeforeOf(c);
  if (!r) return null;
  const [h, m] = time.split(":").map(Number);
  const min = h * 60 + (m || 0);
  const name = DAY_FR[new Date(`${day}T12:00:00Z`).getUTCDay()];
  if (!r.length && closedOn(c, day)) return `Nous sommes fermés ce jour-là (${c.notice!.text.slice(0, 80)}). Propose un autre jour${c.notice!.until ? ` après le ${c.notice!.until.slice(8, 10).replace(/^0/, "")}/${c.notice!.until.slice(5, 7)}` : ""}.`;
  if (!r.length) return `Nous sommes fermés le ${name} ${day.slice(8, 10).replace(/^0/, "")}. Propose un autre jour.`;
  // On accepte jusqu'à 30 minutes (ou le réglage du commerçant) avant la fermeture d'un service.
  if (r.some(([a, b]) => min >= a && min <= b - last)) return null;
  const late = r.find(([, b]) => min > b - last && min < b);
  const hh = (x: number) => `${Math.floor(x / 60) % 24}h${x % 60 ? String(x % 60).padStart(2, "0") : ""}`;
  if (late) return `À ${hh(min)} c'est trop tard : la dernière réservation de ce service est à ${hh(late[1] - last)}. Propose cette heure ou une autre.`;
  return `À ${hh(min)} nous sommes fermés ce ${name}. Nos horaires ce jour-là : ${rangesLabel(r)}. Propose une heure dans ces horaires.`;
}

/** Ouverture des 8 prochains jours, écrite clairement pour l'assistant (ou null si horaires illisibles). */
export function openingAgenda(c: SiteContent, days: { iso: string; label: string }[]): string | null {
  const lines: string[] = [];
  for (const d of days) {
    const r = rangesFor(c, d.iso);
    if (!r) return null;
    lines.push(`${d.label} : ${rangesLabel(r)}`);
  }
  return lines.join(" ; ");
}

/** Le service (midi, soir…) qui contient cette heure, en minutes. null si horaires illisibles ou hors service. */
function serviceOf(c: SiteContent, day: string, time: string): [number, number] | null {
  const r = rangesFor(c, day);
  if (!r) return null;
  const min = toMin(time);
  return r.find(([a, b]) => min >= a && min < b) ?? null;
}

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };

/** Restaurant complet ? (réglage « places max par service ») null = c'est bon ; sinon l'explication. (jury n°6) */
export function capacityProblem(c: SiteContent, day: string, time: string, people: number, load: { day: string; time: string; people: number }[]): string | null {
  const max = c.booking?.maxPerService ?? 0;
  if (!max) return null;
  const svc = serviceOf(c, day, time);
  const same = load.filter((l) => l.day === day && (svc
    ? toMin(l.time) >= svc[0] && toMin(l.time) < svc[1]
    : Math.abs(toMin(l.time) - toMin(time)) < 180));
  const taken = same.reduce((n, l) => n + (l.people || 0), 0);
  if (taken + people <= max) return null;
  const left = Math.max(0, max - taken);
  return left > 0
    ? `Il ne reste que ${left} place${left > 1 ? "s" : ""} pour ce service. Propose moins de personnes ou un autre service.`
    : "Ce service est complet. Propose un autre service ou un autre jour.";
}

/** Jury-500 n°205 : minutes entre la dernière réservation possible et la fermeture (30 par défaut). */
export function lastBeforeOf(c: { booking?: { lastBefore?: number } | null }) {
  return c.booking?.lastBefore ?? 30;
}

/** Jury-500 n°131 : au-delà de ce nombre de personnes, on demande d'appeler (8 par défaut). */
export function groupMaxOf(c: { booking?: { groupMax?: number } | null }) {
  return c.booking?.groupMax ?? 8;
}

/** Heures proposées dans le formulaire (toutes les 15 min, jusqu'à 30 min — ou le réglage — avant la fermeture de chaque service).
    null = horaires illisibles (on laisse l'heure libre) ; [] = fermé ce jour-là. */
export function bookingSlots(c: Pick<SiteContent, "hours" | "specialHours" | "notice"> & { booking?: { lastBefore?: number } | null }, day: string): string[] | null {
  const r = rangesFor(c, day);
  if (!r) return null;
  const last = lastBeforeOf(c);
  const out: string[] = [];
  for (const [a, b] of r) for (let m = Math.ceil(a / 15) * 15; m <= b - last; m += 15) {
    const h = Math.floor(m / 60) % 24;
    out.push(`${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }
  return [...new Set(out)];
}
