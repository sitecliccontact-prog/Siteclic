import { parseWeek, parseTimes } from "./open-now";
import { socialUrl, type SiteContent } from "./schema";

/* Fiche du commerce lue par Google et les assistants IA (données structurées schema.org).
   Horaires au format officiel : avant, ils partaient en texte libre (« Mardi – Samedi 12h – 14h ») que Google ne sait pas lire. */

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** 1500 minutes (1h du matin, le lendemain) → « 01:00 ». Minuit pile à la fermeture → « 23:59 ». */
const clock = (min: number, closing = false) => {
  if (closing && min % 1440 === 0) return "23:59";
  const m = min % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Métier précis, seulement quand le texte du commerce le dit clairement. Sinon « LocalBusiness » (toujours juste). */
const TRADES: [RegExp, string][] = [
  [/\b(boulangerie|boulanger|patisserie|patissier)\b/, "Bakery"],
  [/\b(restaurant|pizzeria|bistrot|brasserie|creperie|trattoria)\b/, "Restaurant"],
  [/\b(coiffure|coiffeur|coiffeuse|barbier)\b/, "HairSalon"],
  [/\b(institut de beaute|estheticienne)\b/, "BeautySalon"],
  [/\b(fleuriste)\b/, "Florist"],
];

export function businessType(c: Pick<SiteContent, "brand" | "hero">) {
  const text = `${c.brand.name} ${c.brand.tagline} ${c.hero.eyebrow}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const found = new Set(TRADES.filter(([re]) => re.test(text)).map(([, t]) => t));
  return found.size === 1 ? [...found][0] : "LocalBusiness";
}

function openingHours(c: SiteContent) {
  const week = c.hours.length ? parseWeek(c.hours) : null;
  if (!week) return undefined; // horaires trop libres pour être lus : on n'annonce rien plutôt qu'une erreur
  const rows = week.flatMap((ranges, day) => ranges.map(([a, b]) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAYS[day], opens: clock(a), closes: clock(b, true) })));
  return rows.length ? rows : undefined;
}

function specialHours(c: SiteContent) {
  const rows = (c.specialHours ?? []).flatMap((s) => {
    const ranges = parseTimes(s.time);
    if (ranges === null) return [];
    const day = { "@type": "OpeningHoursSpecification", validFrom: s.date, validThrough: s.date };
    return ranges.length ? ranges.map(([a, b]) => ({ ...day, opens: clock(a), closes: clock(b, true) })) : [{ ...day, opens: "00:00", closes: "00:00" }];
  });
  return rows.length ? rows : undefined;
}

/** « 12 rue du Port, 83150 Bandol » → rue, code postal et ville séparés, comme Google le demande. Sinon, l'adresse telle quelle. */
export function postalAddress(raw: string) {
  const a = raw.replace(/\s+/g, " ").trim();
  if (!a) return undefined;
  const m = a.match(/^(.*?)[\s,·–-]*\b(\d{5})\b[\s,]*([^,·]+?)(?:[\s,]+France)?$/i);
  if (!m || !m[3].trim()) return a;
  return { "@type": "PostalAddress", streetAddress: m[1].trim() || undefined, postalCode: m[2], addressLocality: m[3].trim(), addressCountry: "FR" };
}

export function businessJsonLd(content: SiteContent, url?: string) {
  const sameAs = [socialUrl("instagram", content.links?.instagram), socialUrl("facebook", content.links?.facebook)].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": businessType(content),
    name: content.brand.name,
    description: content.seo.description || content.hero.subtitle,
    address: postalAddress(content.contact.address),
    telephone: content.contact.phone || undefined,
    email: content.contact.email || undefined,
    image: content.photos[0] || undefined,
    url,
    sameAs: sameAs.length ? sameAs : undefined,
    openingHoursSpecification: openingHours(content),
    specialOpeningHoursSpecification: specialHours(content),
    // Option « Bien sortir sur Google » : mots-clés et ville travaillés par l'IA.
    keywords: content.seoLocal?.keywords.length ? content.seoLocal.keywords.join(", ") : undefined,
    areaServed: content.seoLocal?.city || undefined,
  };
}

/** Balise prête à poser dans la page (« < » protégé pour ne jamais fermer la balise). */
export const ldJson = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
