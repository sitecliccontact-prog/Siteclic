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

/** Option « Assistant IA de réservation », payée au mois par le commerçant (décidée le 26/11).
    Sans option, ou quand la limite du mois est atteinte, le site garde la réservation classique. */
export const AI_PLANS = [
  { id: "essentiel", name: "Essentiel", price: "15 €", quota: 300, note: "Pour un petit commerce" },
  { id: "pro", name: "Pro", price: "39 €", quota: 1000, note: "Pour les maisons très demandées" },
] as const;
export type AiPlanId = (typeof AI_PLANS)[number]["id"];

/** Options en plus pour les commerçants (proposées le 27/11). Débloquées sur les comptes propriétaire SiteClic. */
export const OPTIONS = {
  domaine: { name: "Nom de domaine", price: "15 €/an" },
  newsletter: { name: "Newsletter / SMS", price: "5 €/mois" },
  evenements: { name: "Événements et soirées", price: "4 €/mois" },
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
  mentions: { name: "Mentions légales automatiques", price: "Inclus" },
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

/** Addition payée par code à scanner : commission SiteClic. */
export const TABLE_FEE = 0.01;
/** Pourboires en ligne : commission SiteClic. */
export const TIP_FEE = 0.03;

/** Billets payants : commission SiteClic sur chaque billet vendu en ligne. */
export const TICKET_FEE = 0.05;
/** Rappels par SMS : nombre de SMS compris par mois dans l'option. */
export const REMINDER_SMS_QUOTA = 100;
export type OptionId = keyof typeof OPTIONS;
