import { z } from "zod";

/* Option « Compose ta pizza » : catalogue des bases et des ingrédients dessinés (aucun coût IA).
   Le commerçant choisit lesquels il propose et leur prix ; le visiteur compose sa pizza dans la boîte. */

export const PIZZA_BASES = ["tomate", "creme", "barbecue", "pesto"] as const;
export type PizzaBase = (typeof PIZZA_BASES)[number];
export const BASE_INFO: Record<PizzaBase, { label: string; en: string }> = {
  tomate: { label: "Sauce tomate", en: "Tomato sauce" },
  creme: { label: "Crème fraîche", en: "Cream" },
  barbecue: { label: "Sauce barbecue", en: "Barbecue sauce" },
  pesto: { label: "Pesto basilic", en: "Basil pesto" },
};

export const PIZZA_TOPPINGS = [
  "mozzarella", "chevre", "gorgonzola", "parmesan",
  "jambon", "chorizo", "lardons", "boeuf", "poulet", "anchois", "thon", "saumon",
  "champignons", "olives", "olives-vertes", "poivrons", "poivrons-rouges", "oignons", "tomates-cerises",
  "artichauts", "ananas", "piment", "roquette", "basilic", "oeuf",
] as const;
export type PizzaTopping = (typeof PIZZA_TOPPINGS)[number];

/** Nom, nom anglais, prix conseillé (en euros) et nombre de morceaux posés sur la pizza. */
export const TOPPING_INFO: Record<PizzaTopping, { label: string; en: string; price: number; pieces: number; kind: "fromage" | "viande" | "poisson" | "legume" | "herbe" }> = {
  mozzarella: { label: "Mozzarella", en: "Mozzarella", price: 1.5, pieces: 13, kind: "fromage" },
  chevre: { label: "Chèvre", en: "Goat cheese", price: 2, pieces: 8, kind: "fromage" },
  gorgonzola: { label: "Gorgonzola", en: "Gorgonzola", price: 2, pieces: 12, kind: "fromage" },
  parmesan: { label: "Copeaux de parmesan", en: "Parmesan shavings", price: 1.5, pieces: 14, kind: "fromage" },
  jambon: { label: "Jambon", en: "Ham", price: 2, pieces: 9, kind: "viande" },
  chorizo: { label: "Chorizo", en: "Chorizo", price: 2, pieces: 12, kind: "viande" },
  lardons: { label: "Lardons", en: "Bacon bits", price: 1.5, pieces: 18, kind: "viande" },
  boeuf: { label: "Bœuf haché", en: "Minced beef", price: 2.5, pieces: 20, kind: "viande" },
  poulet: { label: "Poulet grillé", en: "Grilled chicken", price: 2.5, pieces: 10, kind: "viande" },
  anchois: { label: "Anchois", en: "Anchovies", price: 1.5, pieces: 7, kind: "poisson" },
  thon: { label: "Thon", en: "Tuna", price: 2, pieces: 12, kind: "poisson" },
  saumon: { label: "Saumon fumé", en: "Smoked salmon", price: 3, pieces: 7, kind: "poisson" },
  champignons: { label: "Champignons", en: "Mushrooms", price: 1, pieces: 12, kind: "legume" },
  olives: { label: "Olives noires", en: "Black olives", price: 1, pieces: 12, kind: "legume" },
  "olives-vertes": { label: "Olives vertes", en: "Green olives", price: 1, pieces: 12, kind: "legume" },
  poivrons: { label: "Poivrons verts", en: "Green peppers", price: 1, pieces: 12, kind: "legume" },
  "poivrons-rouges": { label: "Poivrons rouges", en: "Red peppers", price: 1, pieces: 12, kind: "legume" },
  oignons: { label: "Oignons rouges", en: "Red onions", price: 1, pieces: 12, kind: "legume" },
  "tomates-cerises": { label: "Tomates cerises", en: "Cherry tomatoes", price: 1.5, pieces: 10, kind: "legume" },
  artichauts: { label: "Artichauts", en: "Artichokes", price: 1.5, pieces: 8, kind: "legume" },
  ananas: { label: "Ananas", en: "Pineapple", price: 1.5, pieces: 11, kind: "legume" },
  piment: { label: "Piment", en: "Chili", price: 1, pieces: 12, kind: "legume" },
  roquette: { label: "Roquette", en: "Rocket", price: 1, pieces: 14, kind: "herbe" },
  basilic: { label: "Basilic frais", en: "Fresh basil", price: 0.5, pieces: 9, kind: "herbe" },
  oeuf: { label: "Œuf", en: "Egg", price: 1, pieces: 1, kind: "legume" },
};

/** Réglages enregistrés sur le site. */
export const PizzaSettingsSchema = z.object({
  enabled: z.boolean(),
  /** Prix de la pizza de base (pâte + sauce), ex. « 9 € ». */
  price: z.string().max(20).default("9 €"),
  bases: z.array(z.enum(PIZZA_BASES)).min(1).max(PIZZA_BASES.length).default(["tomate", "creme"]),
  toppings: z.array(z.object({ id: z.enum(PIZZA_TOPPINGS), price: z.string().max(20) })).max(PIZZA_TOPPINGS.length).default([]),
  /** Nombre maximum d'ingrédients par pizza. */
  max: z.number().int().min(2).max(12).default(8),
});
export type PizzaSettings = z.infer<typeof PizzaSettingsSchema>;

/** Une sélection de départ raisonnable quand le commerçant allume l'option. */
export const DEFAULT_TOPPINGS: PizzaTopping[] = ["mozzarella", "chevre", "parmesan", "jambon", "chorizo", "poulet", "anchois",
  "champignons", "olives", "poivrons", "oignons", "tomates-cerises", "roquette", "basilic", "oeuf"];

export function defaultPizza(): PizzaSettings {
  return {
    enabled: true, price: "9 €", bases: ["tomate", "creme"], max: 8,
    toppings: DEFAULT_TOPPINGS.map((id) => ({ id, price: euroText(TOPPING_INFO[id].price) })),
  };
}

export function euroText(v: number) {
  return `${v.toLocaleString("fr-FR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
}
