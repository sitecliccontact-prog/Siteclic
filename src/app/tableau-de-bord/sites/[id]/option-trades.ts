import type { SiteContent } from "@/lib/site/schema";

/**
 * Jury n°9 (17/12/2026) : l'éditeur ne montre d'abord que les options utiles au MÉTIER du commerçant.
 * Une coiffeuse ne voit pas « Compose ta pizza », un pizzaiolo ne voit pas « Avant / après ».
 * Tout le reste reste disponible derrière « Voir toutes les options » (et la recherche le trouve).
 * Métier non reconnu → on montre tout, comme avant.
 */

export type Trade = "resto" | "boulangerie" | "beaute" | "fleuriste" | "boutique" | "artisan" | "loisirs" | "hebergement";

export const TRADE_NAMES: Record<Trade, string> = {
  resto: "restaurant", boulangerie: "boulangerie et pâtisserie", beaute: "coiffure et beauté", fleuriste: "fleuriste",
  boutique: "boutique", artisan: "artisan et services", loisirs: "loisirs et activités", hebergement: "hébergement",
};

/** Ordre = priorité (le premier qui correspond gagne). */
const RULES: [Trade, RegExp][] = [
  ["hebergement", /g[iî]te|chambres? d.h[oô]te|h[oô]tel|camping|location saisonni|maison d.h[oô]te/],
  ["beaute", /coiff|barb(e|ier|er)|hair|brushing|esth[ée]ti|beaut[ée]|ongl|nail|spa\b|massage|institut|tatou|maquill|cils|sourcil|bien[- ]?[eê]tre/],
  ["fleuriste", /fleur|flori|bouquet|horticult/],
  ["boulangerie", /boulang|p[aâ]tiss|chocolat|viennois|g[aâ]teau|cake ?design|glacier/],
  ["resto", /restaurant|resto\b|bistr|brasserie|pizz|burger|snack|kebab|tacos|sushi|pok[eé]|traiteur|auberge|cantine|trattoria|cr[eê]per|bar\b|bar [àa]|caf[ée]\b|salon de th[ée]|food|grill|wok|cuisine|table d/],
  ["loisirs", /karting|loisir|sport|escape|bowling|golf|club|activit|parc |laser|paintball|accrobranche|piscine|plong[ée]e|surf|v[ée]lo|location de|yoga|danse|fitness|salle de/],
  ["artisan", /plomb|[ée]lectric|menuis|ma[cç]on|peintre|paysag|jardin|couvreur|carrel|architect|immobili|agence|garage|auto|r[ée]novation|b[aâ]timent|chauffag|serrur|d[ée]m[ée]nag|nettoyage|photograph|avocat|notaire|comptab|coach|cours|[ée]cole|th[ée]rapeut|ost[ée]o|kin[ée]|dentist|m[ée]decin|v[ée]t[ée]rin/],
  ["boutique", /boutique|magasin|[ée]picerie|cave|caviste|concept|v[eê]tement|mode|bijou|librair|fromag|boucher|charcut|primeur|torr[ée]fact|vin\b|vins\b|d[ée]co|cadeau|opticien|pharmac/],
];

export function tradeOf(c: Pick<SiteContent, "hero" | "brand" | "seo" | "offer">): Trade | null {
  const who = [c.hero.eyebrow, c.brand.name, c.brand.tagline, c.seo.title, c.offer.title].join(" · ").toLowerCase();
  return RULES.find(([, re]) => re.test(who))?.[0] ?? null;
}

/** Utile à tous les commerces. */
const ALL = [
  "notice", "holidayHours", "reviews", "googleListing", "qr", "stats", "promo", "practical", "gift", "english",
  "googleSeo", "reviewReply", "loyalty", "instagram", "links", "newsletter", "video", "team", "festive", "cinema", "domain", "emailPro", "staff",
];

const BY_TRADE: Record<Trade, string[]> = {
  resto: [
    "menu", "booking", "guarantee", "floor", "assistant", "aiOffer", "voice", "order", "printMenu", "events", "reminders",
    "birthday", "winback", "feedback", "happy", "compose", "allergens", "pairings", "tour",
    "tonight", "waitlist", "groups", "payTable", "tips", "business", "jobs", "planning", "phone",
  ],
  boulangerie: ["menu", "order", "printMenu", "cakes", "compose", "allergens", "shop", "business", "events", "birthday", "jobs", "planning", "screen"],
  beaute: ["appointments", "reminders", "beforeAfter", "compose", "shop", "birthday", "winback", "feedback", "plans", "jobs", "planning", "phone"],
  fleuriste: ["order", "compose", "shop", "events", "business", "birthday", "screen"],
  boutique: ["order", "shop", "events", "screen", "poster", "wheel", "birthday", "winback", "jobs"],
  artisan: ["showcase", "beforeAfter", "quote", "appointments", "jobs", "phone"],
  loisirs: ["agenda", "events", "groups", "plans", "shop", "booking", "tour", "birthday", "jobs", "phone"],
  hebergement: ["stay", "tour", "languages", "events", "reminders", "phone"],
};

/** Les options montrées d'abord pour ce métier (null = tout montrer). */
export function shownFor(trade: Trade | null): Set<string> | null {
  return trade ? new Set([...ALL, ...BY_TRADE[trade]]) : null;
}

/** Une option déjà allumée reste toujours visible, même hors métier. */
export function isOn(c: SiteContent, key: string): boolean {
  const any = c as unknown as Record<string, { enabled?: boolean } | null | undefined>;
  switch (key) {
    case "menu": return Boolean(c.special?.text);
    case "booking": case "guarantee": return Boolean(c.booking?.enabled);
    case "compose": return Boolean(c.compose?.enabled || c.pizza?.enabled);
    case "festive": return Boolean(c.festive && c.festive !== "off");
    case "assistant": case "aiOffer": case "voice": return Boolean(c.assistant?.enabled);
    default: return Boolean(any[key]?.enabled);
  }
}
