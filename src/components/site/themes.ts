import localFont from "next/font/local";
import type { ThemeName } from "@/lib/site/schema";

/* Polices gardées dans le projet (Google Fonts, licence libre OFL) : la mise en ligne ne dépend plus de Google.
   Le 31/12/2026, Google a changé l'adresse de certains fichiers et la construction du site échouait. */
const cormorant = localFont({ src: [{ path: "../../app/fonts/CormorantGaramond.woff2", style: "normal", weight: "500 700" }, { path: "../../app/fonts/CormorantGaramond-Italic.woff2", style: "italic", weight: "500 700" }], variable: "--s-display-cormorant", display: "swap", preload: false, adjustFontFallback: "Times New Roman" });
const archivo = localFont({ src: "../../app/fonts/Archivo.woff2", weight: "500 900", variable: "--s-display-archivo", display: "swap", preload: false });
const dmSerif = localFont({ src: [{ path: "../../app/fonts/DMSerifDisplay.woff2", style: "normal", weight: "400" }, { path: "../../app/fonts/DMSerifDisplay-Italic.woff2", style: "italic", weight: "400" }], variable: "--s-display-dmserif", display: "swap", preload: false, adjustFontFallback: "Times New Roman" });
const playfair = localFont({ src: [{ path: "../../app/fonts/PlayfairDisplay.woff2", style: "normal", weight: "500 700" }, { path: "../../app/fonts/PlayfairDisplay-Italic.woff2", style: "italic", weight: "500 700" }], variable: "--s-display-playfair", display: "swap", preload: false, adjustFontFallback: "Times New Roman" });
const fraunces = localFont({ src: [{ path: "../../app/fonts/Fraunces.woff2", style: "normal", weight: "400 600" }, { path: "../../app/fonts/Fraunces-Italic.woff2", style: "italic", weight: "400 600" }], variable: "--s-display-fraunces", display: "swap", preload: false, adjustFontFallback: "Times New Roman" });
const inter = localFont({ src: "../../app/fonts/Inter.woff2", weight: "100 900", variable: "--s-body-inter", display: "swap", preload: false });
const dmSans = localFont({ src: "../../app/fonts/DMSans.woff2", weight: "100 1000", variable: "--s-body-dmsans", display: "swap", preload: false });
const outfit = localFont({ src: "../../app/fonts/Outfit.woff2", weight: "100 900", variable: "--s-body-outfit", display: "swap", preload: false });

export type Theme = {
  fontClasses: string;
  display: string;
  body: string;
  displayWeight: number;
  displayTracking: string;
  uppercaseTitles?: boolean;
  /** Arrondi des photos et cartes, arrondi des boutons. */
  radius: string;
  btnRadius: string;
  /** Boutons en petites capitales espacées (style maison classique). */
  btnCaps: boolean;
  /** Petits ornements (filets, losange) façon carte de restaurant. */
  ornament: boolean;
  /** Mise en page de l'accueil sans photo : centrée (classique) ou alignée à gauche (éditoriale). */
  heroAlign: "center" | "left";
  colors: { bg: string; surface: string; ink: string; muted: string; line: string; accent: string; onAccent: string; band: string; onBand: string };
};

export const THEMES: Record<ThemeName, Theme> = {
  bistrot: {
    fontClasses: `${cormorant.variable} ${inter.variable}`,
    display: "var(--s-display-cormorant)", body: "var(--s-body-inter)",
    displayWeight: 500, displayTracking: "-0.015em",
    radius: "2px", btnRadius: "0px", btnCaps: true, ornament: true, heroAlign: "center",
    colors: { bg: "#10201a", surface: "#162a22", ink: "#efe7d4", muted: "#a9a592", line: "#2a3d35", accent: "#c8a45e", onAccent: "#10201a", band: "#efe7d4", onBand: "#10201a" },
  },
  atelier: {
    fontClasses: `${archivo.variable} ${inter.variable}`,
    display: "var(--s-display-archivo)", body: "var(--s-body-inter)",
    displayWeight: 800, displayTracking: "-0.05em", uppercaseTitles: false,
    radius: "0px", btnRadius: "0px", btnCaps: false, ornament: false, heroAlign: "left",
    colors: { bg: "#ffffff", surface: "#f4f4f2", ink: "#0d0d0d", muted: "#62625e", line: "#e3e3df", accent: "#e63312", onAccent: "#ffffff", band: "#0d0d0d", onBand: "#ffffff" },
  },
  terracotta: {
    fontClasses: `${dmSerif.variable} ${dmSans.variable}`,
    display: "var(--s-display-dmserif)", body: "var(--s-body-dmsans)",
    displayWeight: 400, displayTracking: "-0.025em",
    radius: "6px", btnRadius: "999px", btnCaps: false, ornament: false, heroAlign: "left",
    colors: { bg: "#f5ece0", surface: "#efe2d1", ink: "#3b2416", muted: "#7a5d4a", line: "#e2d0bb", accent: "#bf5b2c", onAccent: "#fff7ef", band: "#3b2416", onBand: "#f5ece0" },
  },
  minuit: {
    fontClasses: `${playfair.variable} ${inter.variable}`,
    display: "var(--s-display-playfair)", body: "var(--s-body-inter)",
    displayWeight: 400, displayTracking: "-0.02em",
    radius: "0px", btnRadius: "0px", btnCaps: true, ornament: true, heroAlign: "center",
    colors: { bg: "#0b0f1a", surface: "#111726", ink: "#ebe4d2", muted: "#9298a8", line: "#20283a", accent: "#c6a66b", onAccent: "#0b0f1a", band: "#ebe4d2", onBand: "#0b0f1a" },
  },
  jardin: {
    fontClasses: `${fraunces.variable} ${outfit.variable}`,
    display: "var(--s-display-fraunces)", body: "var(--s-body-outfit)",
    displayWeight: 400, displayTracking: "-0.03em",
    radius: "20px", btnRadius: "999px", btnCaps: false, ornament: false, heroAlign: "left",
    colors: { bg: "#eef0e7", surface: "#e3e7da", ink: "#1e2a21", muted: "#5d6b5f", line: "#d3d9c7", accent: "#5f7f63", onAccent: "#f6f7f1", band: "#1e2a21", onBand: "#eef0e7" },
  },
  /** Méditerranée : blanc chaux, bleu profond de la mer, titres à empattements doux. */
  riviera: {
    fontClasses: `${fraunces.variable} ${dmSans.variable}`,
    display: "var(--s-display-fraunces)", body: "var(--s-body-dmsans)",
    displayWeight: 400, displayTracking: "-0.035em",
    radius: "14px", btnRadius: "999px", btnCaps: false, ornament: false, heroAlign: "left",
    colors: { bg: "#f7f4ee", surface: "#ecefee", ink: "#0f2539", muted: "#5a6a78", line: "#dbe2e5", accent: "#1d5f8c", onAccent: "#ffffff", band: "#0f2539", onBand: "#f7f4ee" },
  },
  /** Minimaliste : façon galerie d'art, beaucoup d'espace, typographie fine. */
  galerie: {
    fontClasses: `${outfit.variable} ${inter.variable}`,
    display: "var(--s-body-outfit)", body: "var(--s-body-inter)",
    displayWeight: 300, displayTracking: "-0.045em",
    radius: "0px", btnRadius: "0px", btnCaps: false, ornament: false, heroAlign: "left",
    colors: { bg: "#fafaf7", surface: "#f0f0ec", ink: "#121212", muted: "#6c6c66", line: "#e4e4de", accent: "#121212", onAccent: "#fafaf7", band: "#121212", onBand: "#fafaf7" },
  },
  /** Rétro : brasserie d'antan, crème et bordeaux, titres généreux. */
  retro: {
    fontClasses: `${playfair.variable} ${dmSans.variable}`,
    display: "var(--s-display-playfair)", body: "var(--s-body-dmsans)",
    displayWeight: 700, displayTracking: "-0.02em",
    radius: "4px", btnRadius: "999px", btnCaps: true, ornament: true, heroAlign: "center",
    colors: { bg: "#f3e9d7", surface: "#eadbc1", ink: "#2b1a13", muted: "#6e5646", line: "#dcc7a6", accent: "#8c1c1f", onAccent: "#f8efe0", band: "#8c1c1f", onBand: "#f3e9d7" },
  },
};
