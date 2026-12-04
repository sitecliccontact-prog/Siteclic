import { THEMES } from "@/components/site/themes";
import { applyLook } from "./colors";
import type { SiteContent } from "./schema";

/** Couleurs et polices du site, pour les petites pages à part (lien en bio, écran en vitrine, avis privé). */
export function pageStyle(c: SiteContent) {
  const t = THEMES[c.theme] ?? THEMES.bistrot;
  const col = applyLook(t.colors, c.look);
  return { col, display: t.display, body: t.body, fonts: t.fontClasses };
}
