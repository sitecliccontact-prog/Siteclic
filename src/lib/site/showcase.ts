import { SAMPLE_FLOOR } from "./floor";
import type { SiteContent } from "./schema";

/*
 * Sites d'exemple montrés sur l'accueil (/exemples/…).
 * Commerces FICTIFS (mêmes noms que les vidéos SiteClic), écrits à la main : 0 € d'IA.
 * Photos libres de droits (licence Pexels : usage commercial gratuit, sans attribution obligatoire).
 * Chaque page affiche « Exemple fictif » : ne jamais présenter ces sites comme de vrais clients.
 */

/* Photos libres de droits (licence Pexels). Page d'origine de chacune : https://www.pexels.com/photo/<numéro>/ */
const px = (id: number, w = 1800) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;

export type Showcase = { slug: string; trade: string; city: string; cover: string; content: SiteContent };

const bistrot: SiteContent = {
  theme: "riviera",
  look: { bg: "#fff3e0", ink: "#3a170b", accent: "#a63a14" },
  brand: { name: "Bistrot Lumen", tagline: "Cuisine du marché, vins vivants" },
  hero: {
    eyebrow: "Bistrot à Sanary-sur-Mer",
    title: "Le marché du matin, dans l'assiette du soir",
    subtitle: "Douze tables, une ardoise qui change chaque jour et des vins de vignerons que l'on connaît par leur prénom.",
    cta: "Réserver une table",
  },
  about: {
    title: "Une cuisine qui suit les saisons",
    paragraphs: [
      "Théo passe chaque matin au marché du port avant d'écrire l'ardoise. Ce qui est beau ce jour-là finit dans les cocottes en cuivre : poisson de la criée, légumes des collines, herbes du jardin.",
      "Le soir, la salle s'allume doucement. On vient pour un plat, on reste pour un dernier verre et une conversation au comptoir.",
    ],
  },
  highlights: [
    { title: "Ardoise du jour", text: "Trois entrées, trois plats, trois desserts, réécrits chaque matin." },
    { title: "Vins de vignerons", text: "Une cave courte, du Bandol à l'Ardèche, servie aussi au verre." },
    { title: "Douze tables", text: "Une salle intime, une terrasse aux beaux jours." },
  ],
  offer: {
    title: "La carte",
    intro: "Quelques classiques qui restent, le reste suit le marché.",
    categories: [
      { name: "Pour commencer", items: [
        { name: "Escargots au beurre persillé", description: "Pain grillé au feu de bois", price: "12 €" },
        { name: "Soupe à l'oignon gratinée", description: "Comté affiné 18 mois", price: "10 €" },
      ] },
      { name: "Les plats", items: [
        { name: "Entrecôte, frites maison", description: "Sauce au poivre de Kampot", price: "26 €" },
        { name: "Poisson de la criée", description: "Selon la pêche, légumes rôtis, beurre blanc", price: "24 €" },
        { name: "Gratin de cocotte", description: "Légumes du moment, crème d'ail doux", price: "19 €" },
      ] },
      { name: "Douceurs", items: [
        { name: "Tarte au citron de Menton", description: "", price: "9 €" },
        { name: "Mousse au chocolat noir", description: "Fleur de sel, huile d'olive", price: "8 €" },
      ] },
    ],
  },
  hours: [
    { days: "Mardi – Samedi", time: "12h – 14h · 19h – 22h30" },
    { days: "Dimanche", time: "12h – 14h30" },
    { days: "Lundi", time: "Fermé" },
  ],
  contact: { address: "Quai du Port, 83110 Sanary-sur-Mer", phone: "04 94 00 00 00", email: "" },
  closing: { title: "On vous garde une table ?", text: "La salle est petite : pensez à réserver, surtout le vendredi et le samedi soir." },
  photos: [px(34206671), px(39558540), px(34973513), px(31321857)],
  seo: { title: "Bistrot Lumen, bistrot à Sanary-sur-Mer (exemple)", description: "Exemple de site créé avec SiteClic : un bistrot de marché à Sanary-sur-Mer, ardoise du jour et vins de vignerons." },
  booking: { enabled: true },
  floor: { enabled: true, tables: SAMPLE_FLOOR },
  faq: [
    { q: "Faut-il réserver ?", a: "Le midi, rarement. Le vendredi et le samedi soir, c'est plus prudent." },
    { q: "Avez-vous des plats végétariens ?", a: "Oui, chaque jour au moins une entrée et un plat sur l'ardoise." },
  ],
};

const boulangerie: SiteContent = {
  theme: "terracotta",
  brand: { name: "Maison Avelline", tagline: "Boulangerie au levain" },
  hero: {
    eyebrow: "Boulangerie à Bandol",
    title: "Du levain, du temps, et un four qui s'allume à 4 heures",
    subtitle: "Nos pains lèvent dix-huit heures. Les croissants sortent du four à 7 heures, tous les jours sauf le mercredi.",
    cta: "Commander pour demain",
  },
  about: {
    title: "Le pain comme on l'aime",
    paragraphs: [
      "Claire et Mathis ont repris le fournil en 2021. Farines de meules du Var, levain nourri chaque soir, pas d'additifs : juste de la farine, de l'eau, du sel et de la patience.",
      "Le week-end, la vitrine se remplit de tartes aux fruits du marché et de brioches tressées. Arrivez tôt, elles partent vite.",
    ],
  },
  highlights: [
    { title: "Levain naturel", text: "Dix-huit heures de pousse pour un pain qui se garde." },
    { title: "Farines locales", text: "Blés anciens moulus sur meule de pierre, dans le Var." },
    { title: "Tout est fait ici", text: "Pains, viennoiseries et pâtisseries, chaque matin." },
  ],
  offer: {
    title: "Au fournil",
    intro: "Ce qui sort du four chaque jour.",
    categories: [
      { name: "Pains", items: [
        { name: "Baguette tradition", description: "", price: "1,30 €" },
        { name: "Grand levain", description: "Seigle et blé ancien, le kilo", price: "7,80 €" },
        { name: "Fougasse aux olives", description: "", price: "4,50 €" },
      ] },
      { name: "Viennoiseries", items: [
        { name: "Croissant pur beurre", description: "Beurre AOP Charentes-Poitou", price: "1,40 €" },
        { name: "Pain au chocolat", description: "", price: "1,50 €" },
      ] },
      { name: "Le week-end", items: [
        { name: "Tarte aux fruits du marché", description: "6 parts", price: "22 €" },
        { name: "Brioche tressée", description: "", price: "9 €" },
      ] },
    ],
  },
  hours: [
    { days: "Jeudi – Mardi", time: "6h30 – 13h30 · 15h30 – 19h30" },
    { days: "Mercredi", time: "Fermé" },
  ],
  contact: { address: "Rue des Écoles, 83150 Bandol", phone: "04 94 00 00 01", email: "" },
  closing: { title: "Votre pain vous attend", text: "Réservez votre commande la veille, elle sera prête à l'heure que vous choisissez." },
  photos: [px(30359495), px(38722397), px(30512728), px(30403209)],
  seo: { title: "Maison Avelline, boulangerie au levain à Bandol (exemple)", description: "Exemple de site créé avec SiteClic : une boulangerie au levain naturel à Bandol, pains, viennoiseries et commandes." },
  order: { enabled: true, online: false },
};

const coiffure: SiteContent = {
  theme: "galerie",
  look: { bg: "#fdeedb", ink: "#3a170b", accent: "#a8481f" },
  brand: { name: "Atelier Ondine", tagline: "Coupe, couleur, soin" },
  hero: {
    eyebrow: "Salon de coiffure à La Ciotat",
    title: "Des coupes pensées pour vous, pas pour la tendance",
    subtitle: "On prend le temps de vous écouter avant de prendre les ciseaux. Quatre fauteuils, des couleurs végétales, aucune attente.",
    cta: "Prendre rendez-vous",
  },
  about: {
    title: "Un salon à taille humaine",
    paragraphs: [
      "Ondine a ouvert l'atelier après dix ans dans des salons marseillais. Elle voulait un lieu plus calme, où chaque rendez-vous commence par un vrai diagnostic.",
      "Couleurs végétales, soins sur mesure et coupes faciles à coiffer chez soi : vous repartez avec une coiffure qui vous ressemble.",
    ],
  },
  highlights: [
    { title: "Diagnostic offert", text: "Chaque rendez-vous commence par un échange." },
    { title: "Couleurs végétales", text: "Des colorations douces pour vos cheveux." },
    { title: "Sans attente", text: "Votre fauteuil vous attend à l'heure prévue." },
  ],
  offer: {
    title: "Prestations",
    intro: "Tarifs indicatifs, cheveux courts à longs.",
    categories: [
      { name: "Coupes", items: [
        { name: "Coupe femme", description: "Shampooing, coupe, brushing", price: "48 €" },
        { name: "Coupe homme", description: "Shampooing, coupe, coiffage", price: "29 €" },
        { name: "Coupe enfant", description: "Moins de 12 ans", price: "18 €" },
      ] },
      { name: "Couleur", items: [
        { name: "Couleur végétale", description: "", price: "65 €" },
        { name: "Balayage", description: "Patine comprise", price: "95 €" },
      ] },
      { name: "Soins", items: [
        { name: "Soin profond", description: "Massage du cuir chevelu", price: "25 €" },
      ] },
    ],
  },
  hours: [
    { days: "Mardi – Vendredi", time: "9h30 – 19h" },
    { days: "Samedi", time: "9h – 17h" },
    { days: "Dimanche – Lundi", time: "Fermé" },
  ],
  contact: { address: "Boulevard Anatole France, 13600 La Ciotat", phone: "04 42 00 00 02", email: "" },
  closing: { title: "Votre prochaine coupe commence ici", text: "Choisissez votre prestation et votre heure en ligne, en moins d'une minute." },
  photos: [px(14615061), px(28863315), px(38714663), px(6101922)],
  seo: { title: "Atelier Ondine, salon de coiffure à La Ciotat (exemple)", description: "Exemple de site créé avec SiteClic : un salon de coiffure à La Ciotat, prestations, tarifs et rendez-vous en ligne." },
  appointments: {
    enabled: true,
    staff: ["Ondine", "Lucas"],
    services: [
      { name: "Coupe femme", minutes: 60, price: "48 €" },
      { name: "Coupe homme", minutes: 30, price: "29 €" },
      { name: "Couleur végétale", minutes: 90, price: "65 €" },
      { name: "Balayage", minutes: 120, price: "95 €" },
    ],
    days: [2, 3, 4, 5, 6],
    open: "09:30",
    close: "19:00",
  },
};

export const SHOWCASES: Showcase[] = [
  { slug: "bistrot-lumen", trade: "Restaurant", city: "Sanary-sur-Mer", cover: "/captures/bistrot-lumen.webp", content: bistrot },
  { slug: "maison-avelline", trade: "Boulangerie", city: "Bandol", cover: "/captures/maison-avelline.webp", content: boulangerie },
  { slug: "atelier-ondine", trade: "Coiffeur", city: "La Ciotat", cover: "/captures/atelier-ondine.webp", content: coiffure },
];

export const showcaseBySlug = (slug: string) => SHOWCASES.find((s) => s.slug === slug) ?? null;
