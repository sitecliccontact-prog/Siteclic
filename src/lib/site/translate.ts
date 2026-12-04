import "server-only";
import { ask } from "./generate";
import { SiteContentSchema, type SiteContent } from "./schema";
import type { Lang } from "./i18n";

/** Parties du site traduites (le nom, les photos, le contact et le style ne changent pas). */
export const TranslatedSchema = SiteContentSchema.pick({ brand: true, hero: true, about: true, highlights: true, offer: true, hours: true, closing: true, seo: true });

type Foreign = Exclude<Lang, "fr">;

const TARGET: Record<Foreign, { name: string; hours: string }> = {
  en: { name: "anglais britannique", hours: "« Tue – Sat », « 12pm – 2:30pm »" },
  es: { name: "espagnol (d'Espagne)", hours: "« mar. – sáb. », « 12:00 – 14:30 »" },
  de: { name: "allemand", hours: "« Di. – Sa. », « 12:00 – 14:30 Uhr »" },
  it: { name: "italien", hours: "« mar – sab », « 12:00 – 14:30 »" },
};

/** Traduit le site une seule fois (Sonnet, effort bas ≈ 3 à 5 centimes), puis la traduction est gardée. */
export async function translateTo(c: SiteContent, lang: Foreign) {
  const t = TARGET[lang];
  const source = TranslatedSchema.parse(c);
  const out = await ask(
    TranslatedSchema,
    `Tu traduis le site d'un commerce français en ${t.name} naturel, élégant et chaleureux, comme une agence haut de gamme. Garde exactement la même structure, le même nombre d'éléments et les prix tels quels. Ne traduis pas le nom du commerce ni les noms propres. Les noms de plats français célèbres peuvent rester en français avec une courte précision dans la description. Horaires au format local (ex. ${t.hours}).`,
    `<site>\n${JSON.stringify(source)}\n</site>`,
    "low",
    "eco",
  );
  return { ...out, brand: { ...out.brand, name: c.brand.name } };
}

/** Version anglaise (gardée pour l'ancien bouton « Traduire en anglais »). */
export const translateToEnglish = (c: SiteContent) => translateTo(c, "en");

/** Contenu affiché sur une page traduite (null si pas encore traduit ou traduction plus valable). */
export function translatedContent(c: SiteContent, lang: Foreign): SiteContent | null {
  const parsed = TranslatedSchema.safeParse(c.translations?.[lang]);
  if (!parsed.success) return null;
  return { ...c, ...parsed.data, brand: { ...parsed.data.brand, name: c.brand.name } };
}

export const englishContent = (c: SiteContent) => translatedContent(c, "en");
