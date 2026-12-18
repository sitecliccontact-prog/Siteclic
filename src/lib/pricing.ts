/* Grille de prix SiteClic (décidée le 23/11). Un seul endroit à changer si les prix bougent. */

export const EDITS_PER_SITE = 50;

export const OFFERS = [
  {
    id: "site",
    name: "Un site",
    price: "20 €",
    cents: 2000,
    unit: "paiement unique",
    note: "",
    sites: 1,
    edits: EDITS_PER_SITE,
    features: ["Créé ou repris de votre site actuel par l'IA", "Modifications à la main illimitées", "Mise en ligne en un clic"],
    highlight: false,
  },
  {
    id: "pack5",
    name: "Pack 5 sites",
    price: "50 €",
    cents: 5000,
    unit: "paiement unique",
    note: "soit 10 € le site",
    sites: 5,
    edits: EDITS_PER_SITE * 5,
    /* 17/12 (rapport du jury n°4) : chaque site du pack paie sa propre formule (hébergement), sinon 5 sites pour le prix d'un seul. */
    features: ["5 sites, pour vous ou vos commerces", `soit ${EDITS_PER_SITE} modifications par l'IA par site`, "Modifications à la main illimitées", "Formule (hébergement) comptée pour chaque site"],
    highlight: true,
  },
] as const;

/** Commission SiteClic sur les paiements des réservations (empreinte prélevée ou acompte). */
export const BOOKING_FEE = 0.02;

/** Relief de fond créé par l'IA : 1 € = 5 créations (coût IA ≈ 1 centime chacune, bien sous 30 centimes par achat). */
export const RELIEF_PACK = { price: "1 €", cents: 100, tries: 5 };

/** Pass essai (décidé le 08/12) : 1 € payé une fois = 1 site créé par l'IA + 3 modifications par l'IA.
    Coût IA ≈ 0,40 € + frais Stripe ≈ 0,27 € : il reste ≈ 0,33 €. Remplace l'essai gratuit dès que le paiement Stripe est ouvert. */
export const TRIAL_PASS = { price: "1 €", cents: 100, sites: 1, edits: 3 };

/** Packs de modifications par l'IA à racheter (décidés le 08/12), comme les pièces d'un jeu : plus le pack est grand, moins
    la modification coûte. Coût IA ≈ 5 centimes par modification + frais Stripe ≈ 1,5 % + 0,25 € : il reste de 1,70 € (20)
    à 17,70 € (1 000). Les modifications achetées ne périment pas et s'ajoutent à celles du site. */
export const EDIT_PACKS = [
  { id: "m20", edits: 20, price: "3 €", cents: 300, note: "15 c la modification", highlight: false },
  { id: "m50", edits: 50, price: "6 €", cents: 600, note: "12 c la modification", highlight: false },
  { id: "m100", edits: 100, price: "10 €", cents: 1000, note: "10 c la modification", highlight: true },
  { id: "m500", edits: 500, price: "39 €", cents: 3900, note: "8 c la modification", highlight: false },
  { id: "m1000", edits: 1000, price: "69 €", cents: 6900, note: "7 c la modification", highlight: false },
] as const;
export type EditPackId = (typeof EDIT_PACKS)[number]["id"];

/** Hébergement pour garder le site en ligne. « self » = le client héberge lui-même son site (compte Netlify à son nom) :
    il ne paie que les services SiteClic (mises à jour, réservation, assistant, avis, agenda). Décidé le 02/12. */
export const HOSTING = { year: "30 €", yearMonthly: "2,50 €", month: "2,50 €", yearCents: 3000, monthCents: 250, selfYear: "10 €", selfCents: 1000 };
export type HostingChoice = "an" | "mois" | "moi";
export type OfferId = (typeof OFFERS)[number]["id"];

/** Option « Assistant IA de réservation » : packs de conversations rechargeables, tarif dégressif (07/12 : 10 € / 18 € / 49 € ; 10/12 : essai 3 € + 25 € / 59 € / 169 €,
    remplace les forfaits Essentiel/Pro au mois). Les conversations achetées ne périment pas.
    Chaque site en ligne a AI_FREE conversations offertes pour essayer.
    Sans conversation restante, le site garde la réservation classique (formulaire + plan de salle).
    Coût IA ≈ 0,5 centime par conversation écrite (Haiku) ; un appel vocal en direct (gpt-realtime-2.1, 3 min max)
    ≈ 10 centimes pour une réservation normale, ≈ 22 centimes au pire (décidé le 10/12 : meilleure IA + nouveaux prix). */
export const AI_FREE = 10;
export const AI_PLANS = [
  { id: "p10", name: "Essai · 10 conversations", price: "3 €", cents: 300, quota: 10, note: "pour essayer avec vos clients", highlight: false },
  { id: "p100", name: "100 conversations", price: "25 €", cents: 2500, quota: 100, note: "25 centimes la conversation", highlight: false },
  { id: "p300", name: "300 conversations", price: "59 €", cents: 5900, quota: 300, note: "moins de 20 centimes la conversation", highlight: true },
  { id: "p1000", name: "1 000 conversations", price: "169 €", cents: 16900, quota: 1000, note: "moins de 17 centimes la conversation", highlight: false },
] as const;
export type AiPlanId = (typeof AI_PLANS)[number]["id"];

/** Vidéos d'ouverture faites par l'IA (Mode cinéma), en CRÉDITS (décidé le 09/12).
    Un « Essai » (Veo 3.1 Lite 720p) = 1 crédit, coût ≈ 0,26 $ ; une « Qualité max » (Veo 3.1 Fast 1080p) = 3 crédits, coût ≈ 0,68 $.
    Chaque site payé comprend VIDEO_INCLUDED crédits (3 vidéos qualité max). Les crédits achetés ne périment pas.
    Marge (frais Stripe ≈ 1,5 % + 0,25 € déduits) : 3 € → ~1,6 € ; 8 € → ~4,8 € ; 18 € → ~10 €. */
export const VIDEO_CREDITS = { essai: 1, max: 3 } as const;
export const VIDEO_INCLUDED = 9;
export const VIDEO_PACKS = [
  { id: "v5", name: "Découverte", credits: 5, price: "3 €", cents: 300, note: "1 vidéo qualité max + 2 essais", highlight: false },
  { id: "v13", name: "Pack 3 vidéos", credits: 13, price: "8 €", cents: 800, note: "3 vidéos qualité max + 4 essais", highlight: true },
  { id: "v34", name: "Pack 8 vidéos", credits: 34, price: "18 €", cents: 1800, note: "8 vidéos qualité max + 10 essais", highlight: false },
] as const;
export type VideoPackId = (typeof VIDEO_PACKS)[number]["id"];

/** Options en plus pour les commerçants (proposées le 27/11). Débloquées sur les comptes propriétaire SiteClic. */
export const OPTIONS = {
  domaine: { name: "Nom de domaine", price: "15 €/an" },
  newsletter: { name: "Newsletter / SMS", price: "5 €/mois" },
  evenements: { name: "Événements et soirées", price: "4 €/mois" },
  agenda: { name: "Agenda en ligne", price: "6 €/mois" },
  allergenes: { name: "Allergènes par l'IA", price: "3 € une fois" },
  emploi: { name: "Offres d'emploi", price: "3 €/mois" },
  rapport: { name: "Rapport du lundi", price: "Inclus" },
  parrainage: { name: "Parrainage", price: "Inclus" },
  notifications: { name: "Notifications", price: "Inclus" },
  // Nouvelles options du 04/12/2026
  ardoise: { name: "Ardoise en photo", price: "Inclus" },
  rappels: { name: "Rappels automatiques", price: "5 €/mois" },
  langues: { name: "Espagnol, allemand, italien", price: "3 €/mois" },
  reponsesAvis: { name: "Réponses aux avis", price: "Inclus" },
  gateaux: { name: "Gâteaux sur commande", price: "4 €/mois" },
  roue: { name: "Roue de la chance", price: "4 €/mois" },
  anniversaire: { name: "Cadeau d'anniversaire", price: "Inclus" },
  relance: { name: "Relance des clients absents", price: "3 €/mois" },
  actualites: { name: "Actualités écrites par l'IA", price: "5 €/mois" },
  google: { name: "Bien sortir sur Google", price: "5 €/mois" },
  postsMois: { name: "8 posts Instagram par mois", price: "5 €/mois" },
  lienBio: { name: "Page « lien en bio »", price: "Inclus" },
  groupes: { name: "Privatisation et groupes", price: "4 €/mois" },
  billets: { name: "Billets payants", price: "5 % par billet" },
  happy: { name: "Happy hour automatique", price: "Inclus" },
  ecran: { name: "Écran en vitrine", price: "5 €/mois" },
  satisfaction: { name: "Avis privé de satisfaction", price: "Inclus" },
  abonnements: { name: "Abonnements clients", price: "2 % par paiement" },
  gite: { name: "Gîte et chambres d'hôtes", price: "8 €/mois" },
  devis: { name: "Demandes de devis", price: "5 €/mois" },
  employe: { name: "Accès employé", price: "Inclus" },
  telephone: { name: "Standard téléphonique IA", price: "49 €/mois" },
  // Options du 04/12/2026 (soir)
  addition: { name: "Payer l'addition par code", price: "1 % par paiement" },
  ceSoir: { name: "Tables libres ce soir + plat épuisé", price: "4 €/mois" },
  emailPro: { name: "Adresse e-mail pro", price: "3 €/mois" },
  planning: { name: "Planning des employés", price: "5 €/mois" },
  pourboires: { name: "Pourboires en ligne", price: "3 % par pourboire" },
  affiches: { name: "Affiches et flyers", price: "5 €/mois" },
  accords: { name: "Accords mets et vins", price: "3 € une fois" },
  entreprises: { name: "Commandes des entreprises", price: "5 €/mois" },
  idees: { name: "Boîte à idées et sondage", price: "Inclus" },
  concurrents: { name: "Surveiller les concurrents", price: "5 €/mois" },
  visite: { name: "Visite de la salle en photos", price: "4 €/mois" },
  messages: { name: "Réponses Instagram et Facebook", price: "9 €/mois" },
  pub: { name: "Pub Instagram du quartier", price: "10 €/mois + budget" },
} as const;

/** FORMULES (décidées le 07/12) : toutes les options sont regroupées en 3 formules claires, pour que le client voie UN prix
    et ne se sente pas noyé sous les petits paiements. Essentiel = l'ancien hébergement (même prix).
    À part, seulement ce qui coûte vraiment à l'usage (assistant IA en packs, standard téléphonique IA, budget pub)
    et les petites commissions prises seulement quand le commerçant encaisse de l'argent en ligne.
    08/12 : l'ancienne formule « Essentiel » s'affiche « Hébergement » (même prix, même id "essentiel" pour Stripe),
    et Pro/Premium affichent « Hébergement compris » : le client comprend qu'il n'en prend qu'UNE. */
export const PLANS = [
  {
    id: "essentiel", name: "Hébergement", included: "", month: "2,50 €", year: "30 €", monthCents: 250, yearCents: 3000,
    tagline: "Votre site en ligne, avec tout le nécessaire.",
    features: ["Hébergement rapide et sécurisé", "Réservation par formulaire", "Menu du jour, avis, horaires", "Événements et soirées, gâteaux sur commande", "Décor de fêtes, privatisation et groupes, offres d'emploi", "Roue de la chance, écran en vitrine, relance des clients absents", "Gîte et chambres d'hôtes, planning de l'équipe", "Rapport du lundi, notifications, parrainage", "Mentions légales, accès employé, lien en bio"],
    highlight: false,
  },
  {
    id: "pro", name: "Pro", included: "Hébergement compris", month: "15 €", year: "150 €", monthCents: 1500, yearCents: 15000,
    tagline: "Tous les outils pour remplir votre commerce.",
    features: ["Tout ce qu'il y a dans Hébergement", "Plan de salle : vos clients choisissent leur table", "Agenda en ligne et demandes de devis", "Vitrine de réalisations, « Compose ton… » (pizza, burger, poké, gâteau, bouquet, coupe)", "Site en espagnol, allemand, italien"],
    highlight: true,
  },
  {
    id: "premium", name: "Premium", included: "Hébergement compris", month: "29 €", year: "290 €", monthCents: 2900, yearCents: 29000,
    tagline: "Le grand luxe, et l'IA travaille pour vous.",
    features: ["Tout le Pro", "Mode cinéma : le site animé grand luxe", "Votre nom de domaine et votre adresse e-mail pro", "Rappels et lettres d'info par message (100 par mois)", "8 posts Instagram par mois et actualités écrites par l'IA", "Bien sortir sur Google, réponses Instagram et Facebook"],
    highlight: false,
  },
] as const;
export type PlanId = (typeof PLANS)[number]["id"];

/** Dans quelle formule se trouve chaque option. Les options absentes de cette liste restent « à part » (prix affiché).
    Écrit en texte simple pour couvrir aussi les options pas encore fusionnées. */
export const PLAN_OF: Record<string, PlanId> = {
  // Essentiel
  rapport: "essentiel", parrainage: "essentiel", notifications: "essentiel", ardoise: "essentiel", reponsesAvis: "essentiel",
  anniversaire: "essentiel", lienBio: "essentiel", happy: "essentiel", satisfaction: "essentiel", employe: "essentiel",
  mentions: "essentiel", idees: "essentiel",
  // 08/12 : 5 bonnes options sans coût pour SiteClic, offertes dès le site à 20 € + Hébergement
  evenements: "essentiel", gateaux: "essentiel", decor: "essentiel", emploi: "essentiel", groupes: "essentiel",
  // puis 5 de plus (10 en tout, pas les meilleures : celles-ci restent en Pro et Premium)
  roue: "essentiel", ecran: "essentiel", relance: "essentiel", gite: "essentiel", planning: "essentiel",
  // Pro (le plan de salle passe en Pro le 08/12 ; la réservation par formulaire reste dans l'Hébergement)
  agenda: "pro", langues: "pro", devis: "pro", ceSoir: "pro", visite: "pro", entreprises: "pro",
  vitrine: "pro", pizza: "pro", compose: "pro", planSalle: "pro",
  // Premium
  domaine: "premium", newsletter: "premium", rappels: "premium", allergenes: "premium", actualites: "premium", google: "premium",
  postsMois: "premium", emailPro: "premium", affiches: "premium", accords: "premium", concurrents: "premium", messages: "premium",
  cinema: "premium",
};
export const planName = (id: string) => PLANS.find((p) => p.id === PLAN_OF[id])?.name;
/** Ce qui reste à part : payé seulement à l'usage. */
export const APART = [
  { name: "Assistant IA de réservation", price: `packs dès ${AI_PLANS[0].price}` },
  { name: "Standard téléphonique IA", price: "49 €/mois" },
  { name: "Pub Instagram du quartier", price: "10 €/mois + votre budget" },
  { name: "Paiements reçus en ligne (acompte, billets, addition, pourboires)", price: "1 à 5 %, seulement si vous encaissez" },
] as const;
/** Addition payée par code à scanner : commission SiteClic. */
export const TABLE_FEE = 0.01;
/** Pourboires en ligne : commission SiteClic. */
export const TIP_FEE = 0.03;

/** Billets payants : commission SiteClic sur chaque billet vendu en ligne. */
export const TICKET_FEE = 0.05;
/** Rappels par SMS : nombre de SMS compris par mois dans l'option. */
export const REMINDER_SMS_QUOTA = 100;
export type OptionId = keyof typeof OPTIONS;

/** Mois offerts quand on paie à l'année (calculé : jamais de promesse fausse). Hébergement 30 € = 12 × 2,50 € → 0. */
export function monthsFree(p: { monthCents: number; yearCents: number }) {
  return Math.max(0, Math.round(12 - p.yearCents / p.monthCents));
}

/** Jury-500 n°247 : les tarifs en texte simple, lus par l'Aide IA à partir de cette liste officielle (jamais recopiés à la main). */
export function pricesText() {
  const n = (s: string) => s.replace(/\s/g, " ");
  return [
    `- Gratuit : créer et voir l'aperçu de son site. Essai payant possible : ${TRIAL_PASS.price} = ${TRIAL_PASS.sites} site + ${TRIAL_PASS.edits} modifications par l'IA.`,
    ...OFFERS.map((o) => `- ${o.name} : ${n(o.price)} une fois (${o.edits} modifications par l'IA${o.sites > 1 ? `, ${EDITS_PER_SITE} par site ; chaque site paie sa formule` : ""}).`),
    `- Puis UNE formule par site pour le garder en ligne (on n'en prend qu'une) :`,
    ...PLANS.map((p) => `  · ${p.name} : ${n(p.month)} par mois ou ${n(p.year)} par an${p.included ? ` (${p.included.toLowerCase()})` : ""}. ${p.features.join(" ; ")}.`),
    `  · Héberger son site soi-même (compte Netlify à son nom) : ${HOSTING.selfYear} par an.`,
    `- Les options de l'éditeur sont comprises dans les formules : il n'y a pas de prix par option. Une option marquée Pro ou Premium demande cette formule.`,
    `- À part (payé seulement à l'usage) : ${APART.map((a) => `${a.name} ${n(a.price)}`).join(" ; ")}.`,
    `- Assistant IA de réservation : ${AI_FREE} conversations offertes, puis packs ${AI_PLANS.map((a) => `${a.quota} = ${n(a.price)}`).join(", ")} (sans abonnement, ne périment pas ; le plus grand pack se prend plusieurs fois).`,
    `- Modifications par l'IA en plus : ${EDIT_PACKS.map((e) => `${e.edits} = ${n(e.price)}`).join(", ")} (ne périment pas).`,
    `- Vidéos d'ouverture par l'IA (Mode cinéma) : ${VIDEO_PACKS.map((v) => `${v.name} ${n(v.price)} (${v.note})`).join(", ")}.`,
    `- Relief de fond créé par l'IA : ${RELIEF_PACK.price} les ${RELIEF_PACK.tries} créations.`,
  ].join("\n");
}
