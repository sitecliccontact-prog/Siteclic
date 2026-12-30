import { Alegreya_Sans, Federo, Figtree, Mulish, Tenor_Sans, Young_Serif } from "next/font/google";
import type { Theme } from "../themes";
import type { Kind } from "./kind";

const federo = Federo({ subsets: ["latin"], weight: "400", variable: "--d-federo", preload: false });
const alegreya = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--d-alegreya", preload: false });
const young = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--d-young", preload: false });
const figtree = Figtree({ subsets: ["latin"], variable: "--d-figtree", preload: false });
const tenor = Tenor_Sans({ subsets: ["latin"], weight: "400", variable: "--d-tenor", preload: false });
const mulish = Mulish({ subsets: ["latin"], variable: "--d-mulish", preload: false });

/** `glyph` : largeur moyenne d'une lettre (en em), pour que l'enseigne remplisse la largeur sans déborder. */
export type Look = Pick<Theme, "fontClasses" | "display" | "body" | "radius" | "btnRadius" | "colors"> & { glyph: number };

const resto: Look = {
  fontClasses: `${federo.variable} ${alegreya.variable}`, display: "var(--d-federo)", body: "var(--d-alegreya)", glyph: 0.44,
  radius: "0px", btnRadius: "2px",
  colors: { bg: "#ffffff", surface: "#f1f0ee", ink: "#231514", muted: "#6a5653", line: "#ddd5d2", accent: "#a3080d", onAccent: "#ffffff", band: "#a3080d", onBand: "#ffffff" },
};
const boulange: Look = {
  fontClasses: `${young.variable} ${figtree.variable}`, display: "var(--d-young)", body: "var(--d-figtree)", glyph: 0.545,
  radius: "8px", btnRadius: "8px",
  colors: { bg: "#ffffff", surface: "#e8eef2", ink: "#182632", muted: "#526472", line: "#cdd9e0", accent: "#365c73", onAccent: "#ffffff", band: "#365c73", onBand: "#ffffff" },
};
const salon: Look = {
  fontClasses: `${tenor.variable} ${mulish.variable}`, display: "var(--d-tenor)", body: "var(--d-mulish)", glyph: 0.51,
  radius: "18px", btnRadius: "999px",
  colors: { bg: "#ffffff", surface: "#f7f1e5", ink: "#241b15", muted: "#6b5c51", line: "#e5dac7", accent: "#241b15", onAccent: "#ffffff", band: "#e7c88e", onBand: "#241b15" },
};
export const LOOKS: Record<Kind, Look> = { resto, boulange, salon, commerce: { ...boulange } };
