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
    features: ["Créé ou repris de votre site actuel par l'IA", `${EDITS_PER_SITE} modifications par l'IA incluses`, "Mise en ligne en un clic"],
    highlight: false,
  },
  {
    id: "pack5",
    name: "Pack 5 sites",
    price: "50 €",
    cents: 5000,
    unit: "paiement unique",
    note: "soit 10 € le site",
    features: ["5 sites, pour vous ou vos commerces", `${EDITS_PER_SITE} modifications par l'IA par site`, "Mise en ligne en un clic"],
    highlight: true,
  },
] as const;

/** Commission SiteClic sur les paiements des réservations (empreinte prélevée ou acompte). */
export const BOOKING_FEE = 0.02;

/** Relief de fond créé par l'IA : 1 € = 5 créations (coût IA ≈ 1 centime chacune, bien sous 30 centimes par achat). */
export const RELIEF_PACK = { price: "1 €", cents: 100, tries: 5 };

/** Hébergement pour garder le site en ligne. « self » = le client héberge lui-même son site (compte Netlify à son nom) :
    il ne paie que les services SiteClic (mises à jour, réservation, assistant, avis, agenda). Décidé le 02/12. */
export const HOSTING = { year: "30 €", yearMonthly: "2,50 €", month: "2,50 €", yearCents: 3000, monthCents: 250, selfYear: "10 €", selfCents: 1000 };
export type HostingChoice = "an" | "mois" | "moi";
export type OfferId = (typeof OFFERS)[number]["id"];

/** Option « Assistant IA de réservation » : packs de conversations rechargeables, tarif dégressif (décidé le 07/12 : 10 € / 18 € / 49 €,
    remplace les forfaits Essentiel/Pro au mois). Les conversations achetées ne périment pas.
    Chaque site en ligne a AI_FREE conversations offertes pour essayer.
    Sans conversation restante, le site garde la réservation classique (formulaire + plan de salle).
    Coût IA ≈ 0,5 centime par conversation écrite (Haiku), ≈ 2 à 3 centimes si elle se fait à la voix. */
export const AI_FREE = 10;
export const AI_PLANS = [
  { id: "p100", name: "100 conversations", price: "10 €", cents: 1000, quota: 100, note: "10 centimes la conversation", highlight: false },
  { id: "p300", name: "300 conversations", price: "18 €", cents: 1800, quota: 300, note: "6 centimes la conversation", highlight: true },
  { id: "p1000", name: "1 000 conversations", price: "49 €", cents: 4900, quota: 1000, note: "moins de 5 centimes la conversation", highlight: false },
] as const;
export type AiPlanId = (typeof AI_PLANS)[number]["id"];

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
} as const;

/** Billets payants : commission SiteClic sur chaque billet vendu en ligne. */
export const TICKET_FEE = 0.05;
/** Rappels par SMS : nombre de SMS compris par mois dans l'option. */
export const REMINDER_SMS_QUOTA = 100;
export type OptionId = keyof typeof OPTIONS;
