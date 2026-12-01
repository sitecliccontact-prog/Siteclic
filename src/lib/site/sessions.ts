import type { SiteContent } from "./schema";

/* Agenda en ligne : calcul des jours ouverts et des créneaux (le même calcul est refait dans la base, SQL 21). */

export type Sessions = NonNullable<SiteContent["sessions"]>;

export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
export const parisNowMin = () => toMin(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date()));

/** L'agenda s'affiche seulement s'il est activé et qu'il y a au moins une activité. */
export function liveSessions(c: SiteContent): Sessions | null {
  const s = c.sessions;
  return s?.enabled && s.activities.length && s.days.length && toMin(s.close) > toMin(s.open) ? s : null;
}

/** Jours ouverts à la réservation, à partir d'aujourd'hui (jours fermés compris, marqués). */
export function sessionDays(s: Sessions, from = parisToday()) {
  const out: { day: string; closed: boolean }[] = [];
  const start = new Date(`${from}T12:00:00Z`);
  for (let k = 0; k < s.weeks * 7; k++) {
    const d = new Date(start.getTime() + k * 86400000);
    if (!s.days.includes(d.getUTCDay())) continue;
    const iso = d.toISOString().slice(0, 10);
    out.push({ day: iso, closed: s.closed.includes(iso) });
  }
  return out;
}

/** Heures de départ d'une activité dans la journée. */
export function slotTimes(s: Sessions, minutes: number) {
  const out: string[] = [];
  for (let m = toMin(s.open); m + minutes <= toMin(s.close); m += s.every) out.push(toTime(m));
  return out;
}

export const isBlocked = (s: Sessions, day: string, time: string) => s.blocked.includes(`${day} ${time}`);
