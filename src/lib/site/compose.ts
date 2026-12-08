import { z } from "zod";

/* Option « Compose ton… » : la suite de « Compose ta pizza », adaptée au métier du commerce.
   Restaurant : ton burger, ton poké / bowl / plat de riz, ton plat. Pâtissier : ton gâteau. Fleuriste : ton bouquet.
   Coiffeur : ta coupe. Chaque choix est dessiné (SVG, aucun coût IA à l'affichage).
   L'IA (petit modèle, ≈ 1 centime) peut préparer la liste à partir de la carte du commerçant. */

export const COMPOSE_KINDS = ["burger", "bowl", "plat", "gateau", "bouquet", "coupe"] as const;
export type ComposeKind = (typeof COMPOSE_KINDS)[number];
/** Ce que l'éditeur peut proposer : la pizza (option déjà existante) + les nouveaux. */
export type ComposeChoice = ComposeKind | "pizza";

/** Forme du dessin d'un choix (voir ComposeArt). */
export type Art =
  | "grains" | "cubes" | "slices" | "strips" | "leaves" | "balls" | "crescents" | "sprinkle" | "fries" | "fillet" | "steak"
  | "drizzle" | "mash" | "noodles" | "wedges" | "egg" | "herbs"
  | "bun" | "patty" | "cheese" | "lettuce" | "tomato" | "onion" | "pickles" | "bacon" | "sauce" | "avocado" | "fried-onion"
  | "tier" | "sponge" | "icing" | "berries" | "macarons" | "flowers" | "shavings" | "pearls" | "candles" | "gold"
  | "rose" | "peony" | "tulip" | "sunflower" | "lily" | "lavender" | "gyps" | "ranunculus" | "foliage" | "wrap" | "ribbon"
  | "cut" | "color" | "effect" | "care";

export type ComposeItem = { id: string; step: string; label: string; en: string; price: number; art: Art; c: string; c2?: string; n?: number };
export type ComposeStep = { id: string; label: string; en: string; min: number; max: number };
export type Variant = { id: string; title: string; en: string; noun: string; enNoun: string };

export type KindInfo = {
  label: string; emoji: string;
  variants: Variant[];
  steps: ComposeStep[];
  items: ComposeItem[];
  /** Prix de départ : ce qu'il comprend. */
  base: string; price: number;
  /** Texte du bouton qui « ferme » la création, et de l'attente. */
  close: string; closeEn: string; closing: string; closingEn: string;
  /** Il faut une date (gâteau, bouquet, rendez-vous) ; rendez-vous = pas de paiement en ligne. */
  date: boolean; booking?: boolean;
  /** Petit message écrit (plaque du gâteau, carte du bouquet). */
  message?: { label: string; en: string };
  /** Sélection de départ quand le commerçant allume l'option. */
  defaults: string[];
};

const I = (step: string, id: string, label: string, en: string, price: number, art: Art, c: string, c2?: string, n?: number): ComposeItem => ({ id, step, label, en, price, art, c, c2, n });

export const KINDS: Record<ComposeKind, KindInfo> = {
  burger: {
    label: "Burger", emoji: "🍔",
    variants: [{ id: "burger", title: "Compose ton burger", en: "Build your burger", noun: "burger", enNoun: "burger" }],
    steps: [
      { id: "pain", label: "Le pain", en: "The bun", min: 1, max: 1 },
      { id: "viande", label: "La viande", en: "The patty", min: 1, max: 2 },
      { id: "fromage", label: "Le fromage", en: "Cheese", min: 0, max: 2 },
      { id: "garniture", label: "Les garnitures", en: "Toppings", min: 0, max: 6 },
      { id: "sauce", label: "La sauce", en: "Sauce", min: 0, max: 2 },
    ],
    items: [
      I("pain", "brioche", "Pain brioché", "Brioche bun", 0, "bun", "#e3a24f", "#b86a24"),
      I("pain", "sesame", "Pain au sésame", "Sesame bun", 0, "bun", "#d99a4e", "#a86222", 1),
      I("pain", "noir", "Pain noir", "Black bun", 0.5, "bun", "#3a3534", "#1c1918"),
      I("pain", "complet", "Pain complet", "Wholemeal bun", 0, "bun", "#b98552", "#7f5330", 2),
      I("viande", "boeuf", "Steak de bœuf", "Beef patty", 0, "patty", "#6b3b25", "#3d1f12"),
      I("viande", "poulet", "Poulet croustillant", "Crispy chicken", 0, "patty", "#d49a48", "#a2662a", 1),
      I("viande", "veggie", "Galette végétale", "Veggie patty", 0, "patty", "#7d8a3c", "#4f5a22", 2),
      I("viande", "poisson", "Poisson pané", "Breaded fish", 0, "patty", "#e0b061", "#b07c35", 1),
      I("fromage", "cheddar", "Cheddar", "Cheddar", 1, "cheese", "#f2a516", "#d2810a"),
      I("fromage", "emmental", "Emmental", "Swiss cheese", 1, "cheese", "#f7e08a", "#dcbf55"),
      I("fromage", "raclette", "Raclette", "Raclette", 1.5, "cheese", "#f3d27a", "#d6ac43"),
      I("fromage", "chevre", "Chèvre", "Goat cheese", 1.5, "cheese", "#f8f3e6", "#e2d6bb"),
      I("fromage", "bleu", "Bleu", "Blue cheese", 1.5, "cheese", "#eef0e6", "#6f8aa8"),
      I("garniture", "salade", "Salade", "Lettuce", 0, "lettuce", "#6fbf3f", "#3f8a22"),
      I("garniture", "tomate", "Tomate", "Tomato", 0, "tomato", "#e8432f", "#b9251a"),
      I("garniture", "oignon", "Oignon rouge", "Red onion", 0, "onion", "#b5527e", "#f1d9e6"),
      I("garniture", "oignons-frits", "Oignons frits", "Crispy onions", 0.5, "fried-onion", "#c98a33", "#8d5415"),
      I("garniture", "cornichons", "Cornichons", "Pickles", 0, "pickles", "#7f9a3a", "#55702a"),
      I("garniture", "bacon", "Bacon", "Bacon", 1.5, "bacon", "#b24a3a", "#f0c0a8"),
      I("garniture", "oeuf", "Œuf", "Egg", 1, "egg", "#fff", "#f5a31d"),
      I("garniture", "avocat", "Avocat", "Avocado", 1.5, "avocado", "#a7c957", "#4f772d"),
      I("garniture", "jalapenos", "Jalapeños", "Jalapeños", 0.5, "pickles", "#3f8f2a", "#2a6a1a", 1),
      I("garniture", "champignons", "Champignons", "Mushrooms", 0.5, "onion", "#c9a67a", "#8a6440", 1),
      I("sauce", "ketchup", "Ketchup", "Ketchup", 0, "sauce", "#c8201b"),
      I("sauce", "burger", "Sauce burger", "Burger sauce", 0, "sauce", "#f0a35c"),
      I("sauce", "barbecue", "Barbecue", "Barbecue", 0, "sauce", "#6b2a14"),
      I("sauce", "mayo", "Mayonnaise", "Mayonnaise", 0, "sauce", "#fbf1c7"),
      I("sauce", "poivre", "Sauce au poivre", "Pepper sauce", 0, "sauce", "#9a7350"),
    ],
    base: "pain + viande, avant les extras", price: 11,
    close: "Refermer le burger", closeEn: "Close the burger", closing: "On referme et on emballe…", closingEn: "Wrapping it up…",
    date: false,
    defaults: ["brioche", "sesame", "boeuf", "poulet", "veggie", "cheddar", "chevre", "raclette", "salade", "tomate", "oignon", "oignons-frits", "cornichons", "bacon", "oeuf", "ketchup", "burger", "barbecue", "mayo"],
  },
  bowl: {
    label: "Poké / bowl", emoji: "🥗",
    variants: [
      { id: "poke", title: "Compose ton poké", en: "Build your poke", noun: "poké", enNoun: "poke bowl" },
      { id: "bowl", title: "Compose ton bowl", en: "Build your bowl", noun: "bowl", enNoun: "bowl" },
      { id: "riz", title: "Compose ton plat de riz", en: "Build your rice bowl", noun: "plat de riz", enNoun: "rice bowl" },
      { id: "salade", title: "Compose ta salade", en: "Build your salad", noun: "salade", enNoun: "salad" },
      { id: "wok", title: "Compose ton wok", en: "Build your wok", noun: "wok", enNoun: "wok" },
    ],
    steps: [
      { id: "base", label: "La base", en: "The base", min: 1, max: 2 },
      { id: "proteine", label: "La protéine", en: "Protein", min: 1, max: 2 },
      { id: "garniture", label: "Les garnitures", en: "Toppings", min: 0, max: 6 },
      { id: "sauce", label: "La sauce", en: "Sauce", min: 0, max: 2 },
      { id: "finition", label: "La touche finale", en: "Finishing touch", min: 0, max: 3 },
    ],
    items: [
      I("base", "riz-blanc", "Riz blanc", "White rice", 0, "grains", "#fbf8f1", "#e5dccb"),
      I("base", "riz-vinaigre", "Riz vinaigré", "Sushi rice", 0, "grains", "#fffaf0", "#eadfc6"),
      I("base", "riz-complet", "Riz complet", "Brown rice", 0, "grains", "#d8b98c", "#a88356"),
      I("base", "quinoa", "Quinoa", "Quinoa", 0.5, "grains", "#e9d6a8", "#b8925a", 1),
      I("base", "nouilles", "Nouilles", "Noodles", 0.5, "noodles", "#f2d189", "#c99d47"),
      I("base", "salade-verte", "Salade verte", "Greens", 0, "leaves", "#76b947", "#3f7f25"),
      I("proteine", "saumon", "Saumon", "Salmon", 0, "cubes", "#ff8a5c", "#e85f33", 1),
      I("proteine", "thon", "Thon", "Tuna", 1, "cubes", "#d3394c", "#9e1f33"),
      I("proteine", "poulet", "Poulet", "Chicken", 0, "strips", "#e9bf86", "#b98446"),
      I("proteine", "tofu", "Tofu", "Tofu", 0, "cubes", "#f6ecd2", "#d8c69c"),
      I("proteine", "crevettes", "Crevettes", "Shrimps", 1.5, "crescents", "#ff9e7a", "#e0603b"),
      I("proteine", "boeuf", "Bœuf mariné", "Marinated beef", 1, "strips", "#7b3f2a", "#4a2314"),
      I("garniture", "avocat", "Avocat", "Avocado", 1, "wedges", "#b5d46a", "#5d8a2e"),
      I("garniture", "edamame", "Edamame", "Edamame", 0, "balls", "#86c25a", "#4f8f2e"),
      I("garniture", "concombre", "Concombre", "Cucumber", 0, "slices", "#d9f0b8", "#3f8a3a"),
      I("garniture", "mangue", "Mangue", "Mango", 0.5, "cubes", "#ffbf3c", "#eb8f10"),
      I("garniture", "chou-rouge", "Chou rouge", "Red cabbage", 0, "strips", "#8a3a8f", "#5a1f63", 1),
      I("garniture", "carotte", "Carotte", "Carrot", 0, "strips", "#ff9a2e", "#e06d0a", 1),
      I("garniture", "radis", "Radis", "Radish", 0, "slices", "#fff3f5", "#d6336c"),
      I("garniture", "mais", "Maïs", "Corn", 0, "balls", "#ffd84a", "#e9b10f", 1),
      I("garniture", "wakame", "Algues wakame", "Wakame", 0.5, "herbs", "#3f8f3a", "#1f5a20", 1),
      I("garniture", "ananas", "Ananas", "Pineapple", 0.5, "cubes", "#ffe066", "#e6b80e"),
      I("garniture", "tomates-cerises", "Tomates cerises", "Cherry tomatoes", 0, "slices", "#e8432f", "#b9251a", 1),
      I("garniture", "oeuf", "Œuf mollet", "Soft egg", 1, "egg", "#fff", "#f5a31d"),
      I("sauce", "soja", "Sauce soja sucrée", "Sweet soy", 0, "drizzle", "#4a2612"),
      I("sauce", "sesame", "Sauce sésame", "Sesame sauce", 0, "drizzle", "#d8b47a"),
      I("sauce", "mayo-epicee", "Mayo épicée", "Spicy mayo", 0, "drizzle", "#f08a4b"),
      I("sauce", "teriyaki", "Teriyaki", "Teriyaki", 0, "drizzle", "#6b3216"),
      I("sauce", "citron", "Vinaigrette citron", "Lemon dressing", 0, "drizzle", "#f4e27a"),
      I("finition", "graines-sesame", "Graines de sésame", "Sesame seeds", 0, "sprinkle", "#f5ecd6", "#2a2420"),
      I("finition", "oignons-frits", "Oignons frits", "Crispy onions", 0, "sprinkle", "#c98a33", "#8d5415", 1),
      I("finition", "coriandre", "Coriandre", "Coriander", 0, "herbs", "#4caf50", "#2e7d32"),
      I("finition", "ciboulette", "Ciboulette", "Chives", 0, "sprinkle", "#4a9a3a", "#2d6a22", 2),
      I("finition", "cacahuetes", "Cacahuètes", "Peanuts", 0, "sprinkle", "#d9a35e", "#a8722f", 3),
    ],
    base: "la base + la protéine, avant les extras", price: 12,
    close: "Fermer le bol", closeEn: "Close the bowl", closing: "On pose le couvercle…", closingEn: "Putting the lid on…",
    date: false,
    defaults: ["riz-vinaigre", "riz-complet", "quinoa", "salade-verte", "saumon", "thon", "poulet", "tofu", "avocat", "edamame", "concombre", "mangue", "chou-rouge", "carotte", "radis", "wakame", "soja", "sesame", "mayo-epicee", "graines-sesame", "oignons-frits", "coriandre"],
  },
  plat: {
    label: "Plat", emoji: "🍽️",
    variants: [
      { id: "plat", title: "Compose ton plat", en: "Build your plate", noun: "plat", enNoun: "plate" },
      { id: "assiette", title: "Compose ton assiette", en: "Build your plate", noun: "assiette", enNoun: "plate" },
      { id: "pates", title: "Compose tes pâtes", en: "Build your pasta", noun: "plat de pâtes", enNoun: "pasta" },
    ],
    steps: [
      { id: "plat", label: "Le plat", en: "The main", min: 1, max: 1 },
      { id: "accompagnement", label: "L'accompagnement", en: "On the side", min: 1, max: 2 },
      { id: "sauce", label: "La sauce", en: "Sauce", min: 0, max: 1 },
      { id: "extra", label: "Les petits plus", en: "Extras", min: 0, max: 3 },
    ],
    items: [
      I("plat", "steak", "Pièce de bœuf", "Beef steak", 0, "steak", "#6e3422", "#3a180c"),
      I("plat", "poulet", "Suprême de volaille", "Chicken breast", 0, "fillet", "#e2b273", "#a8702f"),
      I("plat", "poisson", "Filet de poisson", "Fish fillet", 2, "fillet", "#f6ead2", "#cfae78", 1),
      I("plat", "saumon", "Pavé de saumon", "Salmon steak", 2, "fillet", "#ff9466", "#d9633a", 2),
      I("plat", "magret", "Magret de canard", "Duck breast", 3, "steak", "#8a3b30", "#4d1a12", 1),
      I("plat", "boulettes", "Boulettes maison", "Homemade meatballs", 0, "balls", "#7a4128", "#4a2314", 2),
      I("plat", "falafels", "Falafels", "Falafels", 0, "balls", "#9a6a2a", "#5f3f14", 2),
      I("accompagnement", "frites", "Frites maison", "Homemade fries", 0, "fries", "#f4c35a", "#d39a2e"),
      I("accompagnement", "puree", "Purée", "Mashed potatoes", 0, "mash", "#f6e7b8", "#e0c98a"),
      I("accompagnement", "riz", "Riz", "Rice", 0, "grains", "#fbf8f1", "#e5dccb"),
      I("accompagnement", "pates", "Pâtes fraîches", "Fresh pasta", 0, "noodles", "#f2d189", "#c99d47"),
      I("accompagnement", "legumes", "Légumes grillés", "Grilled vegetables", 0, "slices", "#e86a3a", "#7da23c", 2),
      I("accompagnement", "salade", "Salade verte", "Green salad", 0, "leaves", "#76b947", "#3f7f25"),
      I("accompagnement", "haricots", "Haricots verts", "Green beans", 0, "strips", "#5c9e3a", "#386b22", 2),
      I("sauce", "poivre", "Sauce au poivre", "Pepper sauce", 0, "drizzle", "#8b6243"),
      I("sauce", "bearnaise", "Béarnaise", "Béarnaise", 0, "drizzle", "#f3d77a"),
      I("sauce", "champignons", "Sauce champignons", "Mushroom sauce", 0, "drizzle", "#b28b62"),
      I("sauce", "tomate", "Sauce tomate", "Tomato sauce", 0, "drizzle", "#c8321f"),
      I("sauce", "curry", "Curry", "Curry", 0, "drizzle", "#e8a21a"),
      I("extra", "oeuf", "Œuf au plat", "Fried egg", 1, "egg", "#fff", "#f5a31d"),
      I("extra", "parmesan", "Parmesan", "Parmesan", 1, "sprinkle", "#f6e5a8", "#d2b261", 3),
      I("extra", "herbes", "Herbes fraîches", "Fresh herbs", 0, "herbs", "#4caf50", "#2e7d32"),
      I("extra", "citron", "Citron", "Lemon", 0, "wedges", "#ffe066", "#e9c516", 1),
      I("extra", "tomates-cerises", "Tomates cerises", "Cherry tomatoes", 0.5, "slices", "#e8432f", "#b9251a", 1),
    ],
    base: "le plat + son accompagnement, avant les extras", price: 15,
    close: "Dresser l'assiette", closeEn: "Plate it up", closing: "Le chef dresse votre assiette…", closingEn: "The chef is plating…",
    date: false,
    defaults: ["steak", "poulet", "poisson", "frites", "puree", "riz", "legumes", "salade", "poivre", "bearnaise", "oeuf", "herbes"],
  },
  gateau: {
    label: "Gâteau", emoji: "🎂",
    variants: [{ id: "gateau", title: "Compose ton gâteau", en: "Design your cake", noun: "gâteau", enNoun: "cake" }],
    steps: [
      { id: "taille", label: "La taille", en: "Size", min: 1, max: 1 },
      { id: "biscuit", label: "Le biscuit", en: "Sponge", min: 1, max: 1 },
      { id: "nappage", label: "Le nappage", en: "Frosting", min: 1, max: 1 },
      { id: "decor", label: "Le décor", en: "Decoration", min: 0, max: 4 },
    ],
    items: [
      I("taille", "1", "6 à 8 parts", "6–8 servings", 0, "tier", "#000", undefined, 1),
      I("taille", "2", "12 à 15 parts (2 étages)", "12–15 servings (2 tiers)", 20, "tier", "#000", undefined, 2),
      I("taille", "3", "25 à 30 parts (3 étages)", "25–30 servings (3 tiers)", 50, "tier", "#000", undefined, 3),
      I("biscuit", "vanille", "Vanille", "Vanilla", 0, "sponge", "#f3dca0", "#fff6dc"),
      I("biscuit", "chocolat", "Chocolat", "Chocolate", 0, "sponge", "#5a3424", "#c9a07a"),
      I("biscuit", "red-velvet", "Red velvet", "Red velvet", 3, "sponge", "#a3202d", "#fbf3e8"),
      I("biscuit", "citron", "Citron", "Lemon", 0, "sponge", "#f6df78", "#fffbe8"),
      I("biscuit", "pistache", "Pistache", "Pistachio", 3, "sponge", "#b5c97a", "#f4f1dc"),
      I("biscuit", "fraisier", "Fraise", "Strawberry", 2, "sponge", "#f3dca0", "#f06a7a"),
      I("nappage", "nu", "Nu (on voit les couches)", "Naked", 0, "icing", "transparent"),
      I("nappage", "blanc", "Crème blanche", "White cream", 0, "icing", "#fbf7f0", "#ece2d2"),
      I("nappage", "n-chocolat", "Chocolat coulant", "Chocolate drip", 2, "icing", "#3e2015", "#fbf7f0", 1),
      I("nappage", "rose", "Rose poudré", "Blush pink", 2, "icing", "#f6c9cf", "#eeb0b9"),
      I("nappage", "caramel", "Caramel coulant", "Caramel drip", 2, "icing", "#c47a2c", "#f7efe2", 1),
      I("nappage", "n-pistache", "Vert pistache", "Pistachio", 2, "icing", "#cfdca5", "#b8c98a"),
      I("decor", "fruits-rouges", "Fruits rouges", "Red berries", 4, "berries", "#c8102e", "#3b1d5a"),
      I("decor", "macarons", "Macarons", "Macarons", 5, "macarons", "#f4b6c2", "#b8d8a8"),
      I("decor", "fleurs", "Fleurs fraîches", "Fresh flowers", 6, "flowers", "#fbf3f4", "#e9a0ad"),
      I("decor", "copeaux", "Copeaux de chocolat", "Chocolate shavings", 3, "shavings", "#4a2a1a", "#7a4a2a"),
      I("decor", "perles", "Perles dorées", "Gold pearls", 2, "pearls", "#e8c46a", "#b8902a"),
      I("decor", "bougies", "Bougies", "Candles", 1, "candles", "#fbf3e8", "#ffb347"),
      I("decor", "feuille-or", "Feuille d'or", "Gold leaf", 5, "gold", "#e9c25c", "#b88a1e"),
    ],
    base: "le petit gâteau (6 à 8 parts), avant la taille et le décor", price: 28,
    close: "Mettre en boîte", closeEn: "Box it up", closing: "On le pose dans sa boîte…", closingEn: "Into its box…",
    date: true, message: { label: "Message sur la plaque (facultatif)", en: "Message on the plaque (optional)" },
    defaults: ["1", "2", "3", "vanille", "chocolat", "red-velvet", "citron", "fraisier", "nu", "blanc", "n-chocolat", "rose", "caramel", "fruits-rouges", "macarons", "fleurs", "copeaux", "perles", "bougies"],
  },
  bouquet: {
    label: "Bouquet", emoji: "💐",
    variants: [{ id: "bouquet", title: "Compose ton bouquet", en: "Build your bouquet", noun: "bouquet", enNoun: "bouquet" }],
    steps: [
      { id: "fleurs", label: "Les fleurs", en: "Flowers", min: 1, max: 5 },
      { id: "feuillage", label: "Le feuillage", en: "Greenery", min: 0, max: 2 },
      { id: "papier", label: "Le papier", en: "Wrapping", min: 1, max: 1 },
      { id: "ruban", label: "Le ruban", en: "Ribbon", min: 1, max: 1 },
    ],
    items: [
      I("fleurs", "rose-rouge", "Roses rouges", "Red roses", 9, "rose", "#b3122e", "#6e0a1b"),
      I("fleurs", "rose-blanche", "Roses blanches", "White roses", 9, "rose", "#fbf6ee", "#d9cdb8"),
      I("fleurs", "rose-poudree", "Roses poudrées", "Blush roses", 9, "rose", "#f4c3c6", "#d98d95"),
      I("fleurs", "pivoine", "Pivoines", "Peonies", 12, "peony", "#f29bb6", "#c95b80"),
      I("fleurs", "tulipe", "Tulipes", "Tulips", 7, "tulip", "#f0663a", "#c43a1a"),
      I("fleurs", "tournesol", "Tournesols", "Sunflowers", 8, "sunflower", "#ffc81e", "#5a3414"),
      I("fleurs", "renoncule", "Renoncules", "Ranunculus", 10, "ranunculus", "#ff9a6b", "#e0643a"),
      I("fleurs", "lys", "Lys", "Lilies", 10, "lily", "#fbf6f2", "#f2a0b4"),
      I("fleurs", "lavande", "Lavande", "Lavender", 6, "lavender", "#8e7cc3", "#5d4a9a"),
      I("fleurs", "gypsophile", "Gypsophile", "Baby's breath", 5, "gyps", "#ffffff", "#dfe6d8"),
      I("feuillage", "eucalyptus", "Eucalyptus", "Eucalyptus", 4, "foliage", "#8fb0a0", "#5f8475"),
      I("feuillage", "olivier", "Olivier", "Olive branch", 4, "foliage", "#8a9a6a", "#5c6b42", 1),
      I("feuillage", "fougere", "Fougère", "Fern", 3, "foliage", "#4f8f3a", "#2d6a22", 2),
      I("papier", "kraft", "Papier kraft", "Kraft paper", 0, "wrap", "#c69c6d", "#a77b4b"),
      I("papier", "blanc", "Papier blanc", "White paper", 0, "wrap", "#f7f4ee", "#ddd5c8"),
      I("papier", "noir", "Papier noir", "Black paper", 0, "wrap", "#262322", "#111"),
      I("papier", "rose", "Papier rose", "Pink paper", 0, "wrap", "#f3cdd3", "#dca3ad"),
      I("ruban", "satin-rouge", "Satin rouge", "Red satin", 0, "ribbon", "#b3122e"),
      I("ruban", "or", "Doré", "Gold", 0, "ribbon", "#d4a83c"),
      I("ruban", "ruban-blanc", "Blanc", "White", 0, "ribbon", "#fbf8f2"),
      I("ruban", "ficelle", "Ficelle naturelle", "Twine", 0, "ribbon", "#b89768", undefined, 1),
    ],
    base: "l'emballage et la composition, avant les fleurs", price: 5,
    close: "Emballer le bouquet", closeEn: "Wrap the bouquet", closing: "On emballe votre bouquet…", closingEn: "Wrapping your bouquet…",
    date: true, message: { label: "Petit mot sur la carte (facultatif)", en: "Note on the card (optional)" },
    defaults: ["rose-rouge", "rose-blanche", "pivoine", "tulipe", "tournesol", "renoncule", "lavande", "gypsophile", "eucalyptus", "olivier", "kraft", "blanc", "noir", "satin-rouge", "or", "ficelle"],
  },
  coupe: {
    label: "Coupe", emoji: "✂️",
    variants: [{ id: "coupe", title: "Compose ta coupe", en: "Design your haircut", noun: "coupe", enNoun: "haircut" }],
    steps: [
      { id: "coupe", label: "La coupe", en: "The cut", min: 1, max: 1 },
      { id: "couleur", label: "La couleur", en: "Colour", min: 1, max: 1 },
      { id: "effet", label: "L'effet", en: "Effect", min: 0, max: 1 },
      { id: "soin", label: "Les soins", en: "Treatments", min: 0, max: 3 },
    ],
    items: [
      I("coupe", "courte", "Courte", "Short", 0, "cut", "#000", undefined, 0),
      I("coupe", "degrade", "Dégradé homme", "Men's fade", 0, "cut", "#000", undefined, 1),
      I("coupe", "carre", "Carré", "Bob", 10, "cut", "#000", undefined, 2),
      I("coupe", "mi-long", "Mi-long", "Mid-length", 15, "cut", "#000", undefined, 3),
      I("coupe", "long", "Long", "Long", 20, "cut", "#000", undefined, 4),
      I("coupe", "boucles", "Boucles", "Curls", 20, "cut", "#000", undefined, 5),
      I("couleur", "naturel", "Ma couleur naturelle", "My natural colour", 0, "color", "#5a3a24", "#3e2616"),
      I("couleur", "blond", "Blond doré", "Golden blonde", 45, "color", "#d9b06a", "#b88a44"),
      I("couleur", "chatain", "Châtain clair", "Light brown", 40, "color", "#8a5a34", "#5e3a1e"),
      I("couleur", "brun", "Brun profond", "Deep brown", 40, "color", "#3a2318", "#1e120c"),
      I("couleur", "noir", "Noir", "Black", 40, "color", "#1e1b1a", "#0b0a0a"),
      I("couleur", "cuivre", "Cuivré", "Copper", 45, "color", "#b5512a", "#82351a"),
      I("couleur", "polaire", "Blond polaire", "Platinum", 60, "color", "#eae4d8", "#c9c0ae"),
      I("effet", "balayage", "Balayage", "Balayage", 50, "effect", "#e6c387", undefined, 0),
      I("effet", "meches", "Mèches", "Highlights", 45, "effect", "#ecd29c", undefined, 1),
      I("effet", "ombre", "Ombré", "Ombré", 55, "effect", "#e8c98e", undefined, 2),
      I("soin", "soin-profond", "Soin profond", "Deep treatment", 12, "care", "#9ad0c2"),
      I("soin", "brushing", "Brushing", "Blow-dry", 15, "care", "#f0c27b"),
      I("soin", "massage", "Massage du cuir chevelu", "Scalp massage", 10, "care", "#c7a3e0"),
      I("soin", "barbe", "Taille de barbe", "Beard trim", 12, "care", "#b9875a"),
    ],
    base: "shampoing + coupe, avant la couleur et les soins", price: 25,
    close: "Voir le résultat", closeEn: "See the result", closing: "Le miroir vous montre…", closingEn: "Mirror, mirror…",
    date: true, booking: true,
    defaults: ["courte", "degrade", "carre", "mi-long", "long", "boucles", "naturel", "blond", "chatain", "brun", "cuivre", "polaire", "balayage", "meches", "ombre", "soin-profond", "brushing", "barbe"],
  },
};

export const itemOf = (kind: ComposeKind, id: string) => KINDS[kind].items.find((i) => i.id === id);

/** Réglages enregistrés sur le site. */
export const ComposeSettingsSchema = z.object({
  enabled: z.boolean(),
  kind: z.enum(COMPOSE_KINDS),
  /** Nom affiché (poké, bowl, plat de riz…), parmi les variantes du métier. */
  variant: z.string().max(20).default(""),
  /** Prix de départ, ex. « 12 € ». */
  price: z.string().max(20).default(""),
  /** Choix proposés : le dessin (id du catalogue), le nom du commerçant et son prix. */
  items: z.array(z.object({ id: z.string().max(30), label: z.string().max(50), price: z.string().max(20) })).max(60).default([]),
});
export type ComposeSettings = z.infer<typeof ComposeSettingsSchema>;

export function variantOf(s: { kind: ComposeKind; variant?: string }): Variant {
  const vs = KINDS[s.kind].variants;
  return vs.find((v) => v.id === s.variant) ?? vs[0];
}

export function euroText(v: number) {
  return `${v.toLocaleString("fr-FR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })} €`;
}

export function defaultCompose(kind: ComposeKind, variant?: string): ComposeSettings {
  const k = KINDS[kind];
  return {
    enabled: true, kind, variant: variant ?? k.variants[0].id, price: euroText(k.price),
    items: k.defaults.map((id) => itemOf(kind, id)).filter((x): x is ComposeItem => Boolean(x))
      .filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i)
      .map((x) => ({ id: x.id, label: x.label, price: x.price ? euroText(x.price) : "" })),
  };
}

/** Garde seulement les dessins du catalogue, sans doublon. */
export function cleanCompose(s: ComposeSettings): ComposeSettings {
  const seen = new Set<string>();
  const items = s.items.filter((t) => itemOf(s.kind, t.id) && !seen.has(t.id) && seen.add(t.id))
    .map((t) => ({ id: t.id, label: t.label.trim() || itemOf(s.kind, t.id)!.label, price: t.price.trim() }));
  const variant = KINDS[s.kind].variants.some((v) => v.id === s.variant) ? s.variant : KINDS[s.kind].variants[0].id;
  return { ...s, variant, price: s.price.trim(), items };
}

/* ——— Quel « Compose ton… » a du sens pour quel métier ——— */

const RULES: { kind: ComposeChoice; re: RegExp; variant?: string }[] = [
  { kind: "pizza", re: /pizz/ },
  { kind: "burger", re: /burger|smash|fast[- ]?food|snack|diner|food[- ]?truck|street[- ]?food|grill|kebab|tacos/ },
  { kind: "bowl", re: /pok[eé]|bowl/, variant: "poke" },
  { kind: "bowl", re: /sushi|japon|asiat|tha[iï]|wok|vietnam|chinois|cor[ée]en|indien|healthy|v[ée]g[ée]|salad/, variant: "riz" },
  { kind: "plat", re: /restaurant|resto\b|bistr|brasserie|cuisine|traiteur|auberge|cantine|trattoria|osteria|table d|p[aâ]tes|pasta|italien|rotisserie|r[oô]tisserie|grill/ },
  { kind: "gateau", re: /p[aâ]tiss|g[aâ]teau|cake ?design|salon de th[ée]|chocolat|boulang/ },
  { kind: "bouquet", re: /fleur|flori|bouquet|horticult/ },
  { kind: "coupe", re: /coiff|barb(e|ier|er)|hair|brushing|salon de beaut/ },
];
const FOOD: ComposeChoice[] = ["pizza", "burger", "bowl", "plat"];

type Content = {
  brand: { name: string; tagline: string }; hero: { eyebrow: string }; seo: { title: string };
  offer: { title: string; categories: { name: string; items: { name: string }[] }[] };
};

/** Les « Compose ton… » qui ont du sens pour ce commerce (jamais de pâtes pour un coiffeur). Le premier est le plus probable. */
export function composeChoicesFor(c: Content, trade?: string | null): { kind: ComposeChoice; variant?: string }[] {
  const low = (s: string) => s.toLowerCase();
  // Le métier d'abord (titre, accroche) ; la carte seulement pour les métiers de bouche (« coupe de champagne » ≠ coiffeur).
  const who = low([trade ?? "", c.hero.eyebrow, c.brand.name, c.brand.tagline, c.seo.title, c.offer.title].join(" · "));
  const menu = low(c.offer.categories.flatMap((k) => [k.name, ...k.items.slice(0, 30).map((i) => i.name)]).join(" · "));
  const out: { kind: ComposeChoice; variant?: string }[] = [];
  const add = (kind: ComposeChoice, variant?: string) => { if (!out.some((o) => o.kind === kind)) out.push({ kind, variant }); };
  for (const r of RULES) if (r.re.test(who)) add(r.kind, r.variant);
  const food = out.some((o) => FOOD.includes(o.kind));
  if (food) for (const r of RULES) if (FOOD.includes(r.kind) && r.re.test(menu)) add(r.kind, r.variant);
  // Un restaurant peut proposer tous les plats à composer (le plus probable reste en tête).
  if (out.some((o) => o.kind === "plat")) for (const k of FOOD) add(k, k === "bowl" ? "bowl" : undefined);
  return out;
}

/** Texte « Compose ton … » pour un choix de l'éditeur. */
export function choiceTitle(kind: ComposeChoice, variant?: string) {
  if (kind === "pizza") return "Compose ta pizza";
  return (KINDS[kind].variants.find((v) => v.id === variant) ?? KINDS[kind].variants[0]).title;
}
