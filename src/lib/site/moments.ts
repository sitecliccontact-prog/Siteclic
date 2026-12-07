/* Calendrier des fêtes et temps forts du commerce en France (calculé, sans IA, gratuit). */

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const addDays = (day: string, k: number) => new Date(Date.parse(`${day}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

/** Dimanche de Pâques (algorithme de Meeus). */
export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(y, month, day);
}

/** n-ième jour `wd` (0 = dimanche) du mois ; n = -1 pour le dernier. */
function nthWeekday(y: number, m: number, wd: number, n: number) {
  if (n > 0) {
    const first = iso(y, m, 1);
    return addDays(first, ((wd - weekday(first) + 7) % 7) + (n - 1) * 7);
  }
  const last = addDays(iso(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1), -1);
  return addDays(last, -((weekday(last) - wd + 7) % 7));
}

export type Holiday = { date: string; label: string; usual: string };

/** Jours fériés et veilles de fête où les horaires changent souvent. `usual` = horaire proposé par défaut. */
export function holidaysOf(y: number): Holiday[] {
  const e = easter(y);
  return [
    { date: iso(y, 1, 1), label: "Jour de l'an", usual: "Fermé" },
    { date: addDays(e, 1), label: "Lundi de Pâques", usual: "Fermé" },
    { date: iso(y, 5, 1), label: "Fête du Travail", usual: "Fermé" },
    { date: iso(y, 5, 8), label: "Victoire 1945", usual: "Fermé" },
    { date: addDays(e, 39), label: "Ascension", usual: "Fermé" },
    { date: addDays(e, 50), label: "Lundi de Pentecôte", usual: "Fermé" },
    { date: iso(y, 7, 14), label: "Fête nationale", usual: "Fermé" },
    { date: iso(y, 8, 15), label: "Assomption", usual: "Fermé" },
    { date: iso(y, 11, 1), label: "Toussaint", usual: "Fermé" },
    { date: iso(y, 11, 11), label: "Armistice", usual: "Fermé" },
    { date: iso(y, 12, 24), label: "Réveillon de Noël", usual: "9h – 16h" },
    { date: iso(y, 12, 25), label: "Noël", usual: "Fermé" },
    { date: iso(y, 12, 31), label: "Saint-Sylvestre", usual: "9h – 16h" },
  ];
}

/** Les jours fériés à venir (aujourd'hui compris) sur `days` jours. */
export function upcomingHolidays(today: string, days = 120): Holiday[] {
  const y = Number(today.slice(0, 4));
  const end = addDays(today, days);
  return [...holidaysOf(y), ...holidaysOf(y + 1)].filter((h) => h.date >= today && h.date <= end);
}

export type Moment = {
  date: string;
  title: string;
  /** Idée concrète pour le commerçant. */
  idea: string;
  /** Ce qu'il peut faire dans SiteClic. */
  actions: string[];
};

/** Temps forts commerciaux de l'année : fêtes où les clients achètent, réservent, offrent. */
function momentsOf(y: number): Moment[] {
  const e = easter(y);
  // Fête des mères : dernier dimanche de mai, ou 1er dimanche de juin si c'est la Pentecôte.
  let mothers = nthWeekday(y, 5, 0, -1);
  if (mothers === addDays(e, 49)) mothers = addDays(mothers, 7);
  return [
    { date: iso(y, 1, 6), title: "Épiphanie", idea: "La galette des rois se vend tout le mois de janvier : mettez-la en avant et prenez les commandes.", actions: ["Offre du moment", "Commande à emporter"] },
    { date: iso(y, 2, 14), title: "Saint-Valentin", idea: "Un menu ou une offre pour deux, et des cartes cadeaux pour les retardataires.", actions: ["Événements", "Cartes cadeaux", "Offre du moment"] },
    { date: e, title: "Pâques", idea: "Chocolats, brunch ou menu de Pâques : annoncez-le une semaine avant et pensez au lundi férié.", actions: ["Offre du moment", "Horaires des fêtes"] },
    { date: mothers, title: "Fête des mères", idea: "Les clients cherchent un cadeau : proposez une carte cadeau ou une prestation à offrir.", actions: ["Cartes cadeaux", "Offre du moment"] },
    { date: nthWeekday(y, 6, 0, 3), title: "Fête des pères", idea: "Une offre simple à offrir : carte cadeau, menu, coffret.", actions: ["Cartes cadeaux", "Offre du moment"] },
    { date: iso(y, 6, 21), title: "Fête de la musique", idea: "Soirée spéciale ou terrasse ouverte tard : créez l'événement pour remplir la salle.", actions: ["Événements", "Bandeau"] },
    { date: iso(y, 7, 14), title: "14 juillet et vacances", idea: "Indiquez vos horaires d'été et vos jours de congés pour éviter les appels.", actions: ["Horaires des fêtes", "Bandeau"] },
    { date: iso(y, 10, 31), title: "Halloween", idea: "Une animation ou un produit du moment, à montrer en haut de votre site.", actions: ["Offre du moment", "Événements"] },
    { date: nthWeekday(y, 11, 4, 3), title: "Beaujolais nouveau", idea: "Soirée dégustation : places limitées, réservées depuis votre site.", actions: ["Événements"] },
    { date: iso(y, 12, 25), title: "Noël et fêtes de fin d'année", idea: "Horaires des fêtes, commandes de bûches ou menus de réveillon, cartes cadeaux : c'est la période qui rapporte le plus.", actions: ["Horaires des fêtes", "Cartes cadeaux", "Commande à emporter", "Offre du moment"] },
    { date: iso(y, 12, 31), title: "Réveillon du Nouvel An", idea: "Menu de réveillon avec places limitées : créez la soirée et prenez les réservations en ligne.", actions: ["Événements", "Horaires des fêtes"] },
  ];
}

/** Les prochains temps forts : on les montre dès 6 semaines avant (et jusqu'au jour même). */
export function upcomingMoments(today: string, max = 2): Moment[] {
  const y = Number(today.slice(0, 4));
  const end = addDays(today, 42);
  return [...momentsOf(y), ...momentsOf(y + 1)]
    .filter((m) => m.date >= today && m.date <= end)
    .slice(0, max);
}

/** Nombre de jours entre aujourd'hui et `day`. */
export function daysUntil(today: string, day: string) {
  return Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
}
