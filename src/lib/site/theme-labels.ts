import type { ThemeName } from "./schema";

/** Les 8 styles, avec leurs deux couleurs pour la vignette (éditeur et « Personnaliser » de l'aperçu partagé). */
export const THEME_LABELS: { id: ThemeName; label: string; colors: [string, string] }[] = [
  { id: "bistrot", label: "Bistrot", colors: ["#13261f", "#c9a45c"] },
  { id: "atelier", label: "Atelier", colors: ["#ffffff", "#e63312"] },
  { id: "terracotta", label: "Terracotta", colors: ["#f5ece0", "#bf5b2c"] },
  { id: "minuit", label: "Minuit", colors: ["#0d1322", "#c8a96a"] },
  { id: "jardin", label: "Jardin", colors: ["#eef0e7", "#5f7f63"] },
  { id: "riviera", label: "Méditerranée", colors: ["#f7f4ee", "#1d5f8c"] },
  { id: "galerie", label: "Minimaliste", colors: ["#fafaf7", "#121212"] },
  { id: "retro", label: "Rétro", colors: ["#f3e9d7", "#8c1c1f"] },
];

export const FESTIVE_EMOJI: Record<string, string> = { noel: "🎄", "nouvel-an": "🥂", "saint-valentin": "❤️", paques: "🥚", "fete-des-meres": "💐", "14-juillet": "🎆", halloween: "🎃" };
