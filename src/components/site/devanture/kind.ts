import { businessType } from "@/lib/site/structured";
import { parseWeek } from "@/lib/site/open-now";
import type { SiteContent } from "@/lib/site/schema";

/* Mise en page « devanture » : chaque site s'ouvre comme la vraie boutique.
   L'enseigne (le nom, en grand), la vitrine (la photo), puis l'objet du métier :
   l'ardoise du restaurant, les étiquettes de la boulangerie, le nuancier du coiffeur. */

export type Kind = "resto" | "boulange" | "salon" | "commerce";

const KIND: Record<string, Kind> = { Restaurant: "resto", Bakery: "boulange", HairSalon: "salon", BeautySalon: "salon" };
export const kindOf = (c: SiteContent): Kind => KIND[businessType(c)] ?? "commerce";

/** Un article par rubrique (entrée, plat, dessert…) : ce qu'on lit en premier sur l'ardoise ou dans la vitrine. */
export function picks(c: SiteContent, max = 3) {
  const cats = c.offer.categories.map((cat) => cat.items.filter((it) => it.name.trim() && it.price.trim())).filter((l) => l.length);
  const first = cats.map((l) => l[0]);
  const rest = cats.flatMap((l) => l.slice(1));
  return [...first, ...rest].slice(0, max);
}

/** Durée d'une prestation, si elle existe dans les rendez-vous. */
export function minutesFor(c: SiteContent, name: string) {
  const key = name.trim().toLowerCase();
  return c.appointments?.enabled ? c.appointments.services.find((s) => s.name.trim().toLowerCase() === key)?.minutes ?? 0 : 0;
}
/** Vrai quand toutes les prestations à réserver sont déjà dans la liste des tarifs : inutile de les répéter plus bas. */
export function servicesInOffer(c: SiteContent) {
  const names = new Set(c.offer.categories.flatMap((cat) => cat.items.map((it) => it.name.trim().toLowerCase())));
  return Boolean(c.appointments?.services.length && c.appointments.services.every((s) => names.has(s.name.trim().toLowerCase())));
}
export const duration = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`);

const hour = (min: number) => `${Math.floor(min / 60) % 24} h${min % 60 ? ` ${String(min % 60).padStart(2, "0")}` : ""}`;
const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

/** La semaine en barres : chaque jour et ses plages, sur la même échelle d'heures. null si les horaires sont trop libres. */
export function weekBars(c: SiteContent) {
  const week = c.hours.length ? parseWeek(c.hours) : null;
  if (!week) return null;
  const all = week.flat();
  if (!all.length) return null;
  const from = Math.floor(Math.min(...all.map(([a]) => a)) / 60) * 60;
  const to = Math.ceil(Math.max(...all.map(([, b]) => b)) / 60) * 60;
  return [1, 2, 3, 4, 5, 6, 0].map((d) => {
    const ranges = [...week[d]].sort((x, y) => x[0] - y[0]);
    return {
      dow: d,
      day: DAYS[d],
      text: ranges.length ? ranges.map(([a, b]) => `${hour(a)} – ${hour(b)}`) : ["Fermé"],
      closed: !ranges.length,
      bars: ranges.map(([a, b]) => ({ left: ((a - from) / (to - from)) * 100, width: ((b - a) / (to - from)) * 100 })),
    };
  });
}
