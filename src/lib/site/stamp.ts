import type { SiteContent } from "./schema";

/* Jury 29/12 (2e passe) n°84 : savoir si une traduction est encore à jour.
   On garde une petite empreinte des textes traduits ; si les textes français changent, l'empreinte change. */
const KEYS = ["brand", "hero", "about", "highlights", "offer", "hours", "closing", "seo"] as const;

function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${k}:${stable(x)}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "";
}

export function textStamp(c: SiteContent): string {
  let h = 2166136261;
  const s = KEYS.map((k) => stable(c[k])).join("|");
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return `${(h >>> 0).toString(36)}-${s.length}`;
}

export const LANG_LABEL = { en: "anglaise", es: "espagnole", de: "allemande", it: "italienne" } as const;
export type ForeignLang = keyof typeof LANG_LABEL;

/** Langues dont la traduction ne correspond plus aux textes français (rien si la traduction date d'avant cette vérification). */
export function staleLangs(c: SiteContent): ForeignLang[] {
  const t = c.translations;
  if (!t) return [];
  const langs = (Object.keys(LANG_LABEL) as ForeignLang[]).filter((l) => t[l] && t[`${l}Src`]);
  if (!langs.length) return [];
  const now = textStamp(c);
  return langs.filter((l) => t[`${l}Src`] !== now);
}
