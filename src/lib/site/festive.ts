/* Décors de fêtes : le site se pare tout seul pour Noël, Halloween, Pâques… (calculé, sans IA, gratuit). */
import { easter } from "./moments";

export const FESTIVE = ["noel", "nouvel-an", "saint-valentin", "paques", "fete-des-meres", "14-juillet", "halloween"] as const;
export type Festive = (typeof FESTIVE)[number];
/** Réglage du commerçant : « auto » suit le calendrier, « off » = jamais, sinon un décor choisi à la main. */
export const FESTIVE_MODES = ["auto", "off", ...FESTIVE] as const;
export type FestiveMode = (typeof FESTIVE_MODES)[number];
/** Où le décor s'affiche : fond de toute la page, photo du haut, 2e photo (« La maison »), photos de la galerie. */
export const FESTIVE_ZONES = ["fond", "haut", "photo2", "galerie"] as const;
export type FestiveZone = (typeof FESTIVE_ZONES)[number];
export const DEFAULT_ZONES: FestiveZone[] = ["fond", "haut"];

export const FESTIVE_INFO: Record<Festive, { label: string; when: string; hello: Record<string, string> }> = {
  noel: { label: "Noël", when: "du 1er au 26 décembre", hello: { fr: "Joyeux Noël", en: "Merry Christmas", es: "Feliz Navidad", de: "Frohe Weihnachten", it: "Buon Natale" } },
  "nouvel-an": { label: "Nouvel An", when: "du 27 décembre au 3 janvier", hello: { fr: "Bonne année", en: "Happy New Year", es: "Feliz Año Nuevo", de: "Frohes neues Jahr", it: "Buon anno" } },
  "saint-valentin": { label: "Saint-Valentin", when: "du 7 au 14 février", hello: { fr: "Joyeuse Saint-Valentin", en: "Happy Valentine's Day", es: "Feliz San Valentín", de: "Alles Liebe zum Valentinstag", it: "Buon San Valentino" } },
  paques: { label: "Pâques", when: "les 10 jours avant Pâques", hello: { fr: "Joyeuses Pâques", en: "Happy Easter", es: "Felices Pascuas", de: "Frohe Ostern", it: "Buona Pasqua" } },
  "fete-des-meres": { label: "Fête des mères", when: "la semaine de la fête des mères", hello: { fr: "Bonne fête à toutes les mamans", en: "Happy Mother's Day", es: "Feliz Día de la Madre", de: "Alles Gute zum Muttertag", it: "Buona festa della mamma" } },
  "14-juillet": { label: "14 juillet", when: "du 12 au 14 juillet", hello: { fr: "Bon 14 juillet", en: "Happy Bastille Day", es: "Feliz 14 de julio", de: "Schönen 14. Juli", it: "Buon 14 luglio" } },
  halloween: { label: "Halloween", when: "du 17 au 31 octobre", hello: { fr: "Joyeux Halloween", en: "Happy Halloween", es: "Feliz Halloween", de: "Fröhliches Halloween", it: "Buon Halloween" } },
};

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const addDays = (day: string, k: number) => new Date(Date.parse(`${day}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10);

/** Fête des mères : dernier dimanche de mai, ou 1er dimanche de juin si c'est la Pentecôte. */
function mothersDay(y: number) {
  const lastMay = iso(y, 5, 31);
  let d = addDays(lastMay, -new Date(`${lastMay}T12:00:00Z`).getUTCDay());
  if (d === addDays(easter(y), 49)) d = addDays(d, 7);
  return d;
}

/** Le décor de la période (aujourd'hui = AAAA-MM-JJ, heure de Paris), ou null. */
export function festiveOn(today: string): Festive | null {
  const y = Number(today.slice(0, 4));
  const md = today.slice(5);
  if (md >= "12-27" || md <= "01-03") return "nouvel-an";
  if (md >= "12-01" && md <= "12-26") return "noel";
  if (md >= "02-07" && md <= "02-14") return "saint-valentin";
  const e = easter(y);
  if (today >= addDays(e, -10) && today <= addDays(e, 1)) return "paques";
  const m = mothersDay(y);
  if (today >= addDays(m, -6) && today <= m) return "fete-des-meres";
  if (md >= "07-12" && md <= "07-14") return "14-juillet";
  if (md >= "10-17" && md <= "10-31") return "halloween";
  return null;
}

/** Le décor à montrer pour ce réglage. Sans réglage : aucun décor (le commerçant choisit). */
export function activeFestive(mode: FestiveMode | undefined, today: string): Festive | null {
  if (!mode || mode === "off") return null;
  if (mode === "auto") return festiveOn(today);
  return mode;
}

/** Prochain décor automatique (pour l'expliquer dans l'éditeur). */
export function nextFestive(today: string): { festive: Festive; date: string } | null {
  for (let k = 0; k < 370; k++) {
    const d = addDays(today, k);
    const f = festiveOn(d);
    if (f) return { festive: f, date: d };
  }
  return null;
}
