/* « Ouvert maintenant » : lit les horaires écrits librement (« Mardi – Samedi », « 12h – 14h · 19h – 22h »)
   et dit si le commerce est ouvert, à l'heure de Paris. Si les horaires sont trop libres pour être lus, on n'affiche rien. */

type Row = { days: string; time: string };
/** Pour chaque jour (0 = dimanche … 6 = samedi) : les plages ouvertes, en minutes depuis minuit. */
export type Week = [number, number][][];

const DAY_WORDS: [RegExp, number][] = [
  [/^(lundi|lun|monday|mon)$/, 1], [/^(mardi|mar|tuesday|tue|tues)$/, 2], [/^(mercredi|mer|wednesday|wed)$/, 3],
  [/^(jeudi|jeu|thursday|thu|thur|thurs)$/, 4], [/^(vendredi|ven|friday|fri)$/, 5], [/^(samedi|sam|saturday|sat)$/, 6],
  [/^(dimanche|dim|sunday|sun)$/, 0],
];
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function dayOf(word: string) {
  return DAY_WORDS.find(([re]) => re.test(word))?.[1] ?? null;
}

/** « Mardi – Samedi, dimanche » → [2,3,4,5,6,0] */
export function parseDays(text: string): number[] {
  const t = norm(text);
  // « tlj sauf lundi », « tous les jours sauf le dimanche » : tous les jours, moins ceux d'après « sauf ».
  const [kept, ...except] = t.split(/\bsauf\b|\bexcept\b/);
  if (except.length) {
    const off = parseDays(except.join(","));
    const on = kept.replace(/[^a-z0-9]/g, "") ? parseDays(kept) : [0, 1, 2, 3, 4, 5, 6];
    return off.length ? on.filter((d) => !off.includes(d)) : [];
  }
  if (/\btlj\b|tous les jours|7\s*j\s*\/\s*7|7\/7|every ?day|daily/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  const out = new Set<number>();
  for (const part of t.split(/,|;|\bet\b|&|\band\b|\+/)) {
    const tokens = [...part.matchAll(/[a-z]+/g)].map((m) => ({ d: dayOf(m[0]), i: m.index ?? 0 })).filter((x) => x.d !== null) as { d: number; i: number }[];
    if (!tokens.length) continue;
    const between = tokens.length === 2 ? part.slice(tokens[0].i, tokens[1].i) : "";
    if (tokens.length === 2 && /[-–—]|\bau\b|\ba\b|\bto\b|through|until/.test(between)) {
      let d = tokens[0].d;
      for (let n = 0; n < 7; n++) { out.add(d); if (d === tokens[1].d) break; d = (d + 1) % 7; }
    } else tokens.forEach((x) => out.add(x.d));
  }
  return [...out];
}

/** « 12h – 14h30 · 19h – 22h » → [[720, 870], [1140, 1320]] (vide si « Fermé ») */
export function parseTimes(text: string): [number, number][] | null {
  const t = norm(text);
  if (/ferm|closed|repos/.test(t)) return [];
  const out: [number, number][] = [];
  const re = /(\d{1,2})\s*(?:h|:|\.)?\s*(\d{2})?\s*(?:h)?\s*(?:-|–|—|a|à|to|jusqu'?a)\s*(\d{1,2})\s*(?:h|:|\.)?\s*(\d{2})?/g;
  for (const m of t.matchAll(re)) {
    const a = Number(m[1]) * 60 + Number(m[2] ?? 0);
    let b = Number(m[3]) * 60 + Number(m[4] ?? 0);
    if (Number(m[1]) > 24 || Number(m[3]) > 24) continue;
    if (b <= a) b += 24 * 60; // ferme après minuit
    out.push([a, b]);
  }
  return out.length ? out : null;
}

/** Semaine complète, ou null si les horaires ne sont pas lisibles. */
export function parseWeek(rows: Row[]): Week | null {
  const week: Week = [[], [], [], [], [], [], []];
  let understood = 0;
  for (const r of rows) {
    const days = parseDays(r.days);
    const times = parseTimes(r.time);
    if (!days.length || times === null) continue;
    understood++;
    for (const d of days) week[d].push(...times);
  }
  return understood > 0 && understood === rows.length ? week : null;
}

export type OpenState = { open: boolean; soon: boolean; label: string };

const fmt = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
};
const DAY_FR = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const DAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Jour de Paris décalé de k jours (AAAA-MM-JJ). */
function shiftDay(iso: string, k: number) {
  return new Date(Date.parse(`${iso}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10);
}

/** État à un instant donné (heure de Paris). `special` = horaires des fêtes (un jour précis), prioritaires sur la semaine. */
export function openState(week: Week, now = new Date(), lang: string = "fr", special: { date: string; time: string }[] = []): OpenState {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const min = Number(get("hour")) * 60 + Number(get("minute"));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now);
  const overrides = new Map<string, [number, number][]>();
  for (const s of special) {
    const t = parseTimes(s.time);
    if (t) overrides.set(s.date, t);
  }
  /** Plages du jour situé k jours après aujourd'hui (k peut valoir -1). */
  const rangesOf = (k: number) => overrides.get(shiftDay(today, k)) ?? week[(day + k + 7) % 7];
  const en = lang !== "fr";
  // Ouvert ? (plages du jour, ou plage de la veille qui finit après minuit)
  const ranges: [number, number][] = [...rangesOf(0), ...rangesOf(-1).map(([a, b]) => [a - 1440, b - 1440] as [number, number])];
  const cur = ranges.find(([a, b]) => min >= a && min < b);
  if (cur) {
    const soon = cur[1] - min <= 45;
    return { open: true, soon, label: en ? `${soon ? "Closing soon" : "Open now"} · until ${fmt(cur[1])}` : `${soon ? "Ferme bientôt" : "Ouvert"} · jusqu'à ${fmt(cur[1])}` };
  }
  // Prochaine ouverture, sur les 7 jours qui viennent.
  for (let k = 0; k < 8; k++) {
    const d = (day + k) % 7;
    const next = rangesOf(k).map(([a]) => a).filter((a) => k > 0 || a > min).sort((x, y) => x - y)[0];
    if (next === undefined) continue;
    const when = k === 0 ? (en ? `today at ${fmt(next)}` : `à ${fmt(next)}`)
      : k === 1 ? (en ? `tomorrow at ${fmt(next)}` : `demain à ${fmt(next)}`)
      : en ? `${DAY_EN[d]} at ${fmt(next)}` : `${DAY_FR[d]} à ${fmt(next)}`;
    return { open: false, soon: false, label: en ? `Closed · opens ${when}` : `Fermé · ouvre ${when}` };
  }
  return { open: false, soon: false, label: en ? "Closed" : "Fermé" };
}

/** Plages d'ouverture d'un jour précis (AAAA-MM-JJ), horaires des fêtes compris.
    [] = fermé ce jour-là ; null = horaires pas lisibles (on ne peut rien affirmer). */
export function rangesOn(rows: Row[], special: { date: string; time: string }[] | undefined, iso: string): [number, number][] | null {
  const s = (special ?? []).find((x) => x.date === iso);
  if (s) {
    const t = parseTimes(s.time);
    if (t) return t;
  }
  const week = rows.length ? parseWeek(rows) : null;
  if (!week) return null;
  return week[new Date(`${iso}T12:00:00Z`).getUTCDay()];
}

/** « 12h – 14h30 et 19h – 22h », ou « fermé ». */
export function rangesLabel(r: [number, number][]) {
  return r.length ? r.map(([a, b]) => `${fmt(a)} – ${fmt(b)}`).join(" et ") : "fermé";
}

const parisNow = (now: Date) => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(":").map(Number);
  return { day: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now), min: h * 60 + m };
};
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const isInside = (r: [number, number][], m: number) => r.some(([a, b]) => (m >= a && m <= b) || (m + 1440 >= a && m + 1440 <= b));

/** Jury 29/12 n°3 : quel jour retirer une commande à cette heure ? Aujourd'hui si c'est encore possible, sinon le prochain
    jour ouvert (demain, ou jusqu'à `ahead` jours). day = null : fermé à cette heure-là. undefined : horaires illisibles. */
export function pickupDay(rows: Row[], special: { date: string; time: string }[] | undefined, time: string, ahead = 1, closed: (day: string) => boolean = () => false, now = new Date()): string | null | undefined {
  const at = parisNow(now);
  const m = minutesOf(time);
  if (rangesOn(rows, special, at.day) === null) return undefined;
  for (let k = 0; k <= ahead; k++) {
    const day = shiftDay(at.day, k);
    const r = rangesOn(rows, special, day);
    if (r === null || closed(day)) continue;
    // Aujourd'hui, une heure déjà passée ne compte pas (sauf une fermeture après minuit : commande à 23 h pour 0 h 30).
    if (k === 0 && m < at.min && !r.some(([a, b]) => m + 1440 >= a && m + 1440 <= b)) continue;
    if (isInside(r, m)) return day;
  }
  return null;
}

/** Jury 01/01 n°22 : l'heure de retrait proposée au départ. L'heure habituelle si elle est encore possible aujourd'hui,
    sinon dans 20 minutes si c'est ouvert, sinon la prochaine ouverture. Horaires illisibles : l'heure habituelle ou dans 30 minutes. */
export function nextPickup(rows: Row[], special: { date: string; time: string }[] | undefined, usual: string, now = new Date()): string {
  const at = parisNow(now);
  const u = minutesOf(usual);
  const hm = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const soon = Math.ceil((at.min + 20) / 15) * 15;
  const today = rangesOn(rows, special, at.day);
  if (today === null) return u >= soon || soon >= 1320 ? usual : hm(soon);
  if (u >= soon && isInside(today, u)) return usual;
  const open = today.filter(([a, b]) => soon >= a && soon <= b).length;
  if (open) return hm(soon);
  const later = today.map(([a]) => a).filter((a) => a >= soon).sort((a, b) => a - b)[0];
  if (later !== undefined) return hm(later);
  for (let k = 1; k <= 7; k++) {
    const r = rangesOn(rows, special, shiftDay(at.day, k));
    if (r?.length) return isInside(r, u) ? usual : hm(Math.min(...r.map(([a]) => a)));
  }
  return usual;
}

/** Jury 29/12 n°4 : le créneau tombe-t-il pendant une pause (ex. midi) ou un jour exceptionnellement fermé ?
    Les heures du matin et du soir restent celles choisies dans l'option « rendez-vous ». */
export function duringBreak(rows: Row[], special: { date: string; time: string }[] | undefined, day: string, start: number, minutes: number): boolean {
  const r = rangesOn(rows, special, day);
  if (!r) return false;
  if (!r.length) return (special ?? []).some((s) => s.date === day);
  const sorted = [...r].sort((a, b) => a[0] - b[0]);
  return sorted.some(([, end], i) => i + 1 < sorted.length && start < sorted[i + 1][0] && start + minutes > end);
}
