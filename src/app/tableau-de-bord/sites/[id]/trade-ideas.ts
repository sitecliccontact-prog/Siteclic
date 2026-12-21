import type { Trade } from "./option-trades";

/* Jury-500 n°65, 69, 234 et 233 : les idées proposées dans l'éditeur parlent du métier du commerçant
   (une coiffeuse ne voit plus « plat du jour à 14 € » ni « happy hour »). Métier non reconnu → idées générales. */

const GENERAL_SUGGESTIONS = [
  "On ferme à 19h le samedi",
  "Ajoute une nouveauté à 15 €",
  "Rends les textes plus courts",
  "Passe à un style plus moderne",
];

const SUGGESTIONS: Record<Trade, string[]> = {
  resto: ["On ferme à 19h le samedi", "Ajoute un plat du jour à 14 €", "Rends les textes plus courts", "Passe à un style plus moderne"],
  boulangerie: ["On ferme à 13h le dimanche", "Ajoute une galette des rois à 18 €", "Rends les textes plus courts", "Passe à un style plus moderne"],
  beaute: ["On ferme à 18h le samedi", "Ajoute une coupe homme à 25 €", "Rends les textes plus courts", "Passe à un style plus doux"],
  fleuriste: ["On ferme à 13h le dimanche", "Ajoute un bouquet de saison à 35 €", "Rends les textes plus courts", "Passe à un style plus moderne"],
  boutique: ["On ferme à 19h le samedi", "Ajoute un nouveau produit à 20 €", "Rends les textes plus courts", "Passe à un style plus moderne"],
  artisan: ["On ne travaille pas le samedi", "Ajoute un dépannage en urgence", "Rends les textes plus courts", "Passe à un style plus sérieux"],
  loisirs: ["On ouvre à 10h le dimanche", "Ajoute une formule groupe à 20 € par personne", "Rends les textes plus courts", "Passe à un style plus dynamique"],
  hebergement: ["L'arrivée se fait à partir de 16h", "Ajoute une chambre double à 90 € la nuit", "Rends les textes plus courts", "Passe à un style plus chaleureux"],
};

export function suggestionsFor(trade: Trade | null) {
  return trade ? SUGGESTIONS[trade] : GENERAL_SUGGESTIONS;
}

const FAQ_COMMON = ["Y a-t-il un parking à proximité ?", "Quels moyens de paiement acceptez-vous ?", "Le lieu est-il accessible en fauteuil roulant ?", "Faites-vous des cartes cadeaux ?"];

const FAQ: Record<Trade, string[]> = {
  resto: ["Faut-il réserver ?", "Proposez-vous des options végétariennes ?", "Peut-on privatiser les lieux ?", "Les animaux sont-ils acceptés ?"],
  boulangerie: ["Peut-on commander un gâteau à l'avance ?", "Avez-vous du pain sans gluten ?", "À quelle heure sort le pain chaud ?", "Faites-vous les commandes pour les entreprises ?"],
  beaute: ["Faut-il prendre rendez-vous ?", "Coupez-vous les enfants ?", "Combien de temps dure une couleur ?", "Quels produits utilisez-vous ?"],
  fleuriste: ["Livrez-vous à domicile ?", "Peut-on commander pour un mariage ?", "Peut-on ajouter un petit mot avec le bouquet ?", "Faites-vous les compositions pour un deuil ?"],
  boutique: ["Peut-on échanger un article ?", "Faites-vous des paquets cadeaux ?", "Peut-on réserver un article ?", "Livrez-vous ?"],
  artisan: ["Le devis est-il gratuit ?", "Dans quelle zone intervenez-vous ?", "Intervenez-vous en urgence ?", "Êtes-vous assuré ?"],
  loisirs: ["Faut-il réserver ?", "À partir de quel âge ?", "Faites-vous des tarifs pour les groupes ?", "Que faut-il apporter ?"],
  hebergement: ["À quelle heure peut-on arriver ?", "Les animaux sont-ils acceptés ?", "Le petit-déjeuner est-il compris ?", "Y a-t-il le Wi-Fi ?"],
};

export function faqIdeasFor(trade: Trade | null) {
  return trade ? [...FAQ[trade], ...FAQ_COMMON] : [...FAQ.resto.slice(0, 2), ...FAQ_COMMON];
}

type Promo = { title: string; text: string; code: string };

const PROMO_COMMON: Promo = { title: "-10 % sur votre première visite", text: "Montrez ce code en caisse.", code: "BIENVENUE" };

const PROMOS: Record<Trade, Promo[]> = {
  resto: [
    { title: "Le dessert offert ce week-end", text: "Pour tout menu commandé, sur place.", code: "" },
    { title: "Happy hour de 17 h à 19 h", text: "Cocktails et planches à prix doux.", code: "" },
  ],
  boulangerie: [
    { title: "La 6e viennoiserie offerte", text: "Tous les matins jusqu'à dimanche.", code: "" },
    { title: "-15 % sur les gâteaux commandés 3 jours avant", text: "Pour vos anniversaires et fêtes.", code: "" },
  ],
  beaute: [
    { title: "-20 % sur le 1er balayage", text: "Pour toute nouvelle cliente, sur rendez-vous.", code: "" },
    { title: "Le soin offert avec la coupe", text: "Cette semaine seulement.", code: "" },
  ],
  fleuriste: [
    { title: "Le petit mot offert avec chaque bouquet", text: "Jusqu'à dimanche.", code: "" },
    { title: "-10 % sur les bouquets de saison", text: "Tant qu'il y en a.", code: "" },
  ],
  boutique: [
    { title: "2 achetés, le 3e offert", text: "Sur toute la boutique, jusqu'à dimanche.", code: "" },
    { title: "Le paquet cadeau offert", text: "Pour tout achat cette semaine.", code: "" },
  ],
  artisan: [
    { title: "Le déplacement offert", text: "Pour tout devis accepté ce mois-ci.", code: "" },
    { title: "-10 % sur l'entretien annuel", text: "Réservez avant la fin du mois.", code: "" },
  ],
  loisirs: [
    { title: "-15 % pour les groupes de 6 et plus", text: "Sur réservation, en semaine.", code: "" },
    { title: "La 2e session à moitié prix", text: "Le même jour, jusqu'à dimanche.", code: "" },
  ],
  hebergement: [
    { title: "La 3e nuit offerte", text: "Pour tout séjour réservé ce mois-ci.", code: "" },
    { title: "Le petit-déjeuner offert", text: "Pour les séjours de 2 nuits et plus.", code: "" },
  ],
};

export function promoIdeasFor(trade: Trade | null): Promo[] {
  if (!trade) return [PROMO_COMMON, { title: "2 achetés, le 3e offert", text: "Jusqu'à dimanche.", code: "" }, { title: "Un petit cadeau pour toute visite", text: "Cette semaine seulement.", code: "" }];
  return [PROMO_COMMON, ...PROMOS[trade]];
}

/** Jury-500 n°233 : l'option clé du métier passe tout en haut de « L'essentiel ». */
export const KEY_OPTIONS: Record<Trade, string[]> = {
  resto: ["menu", "booking"],
  boulangerie: ["order", "menu"],
  beaute: ["appointments"],
  fleuriste: ["order"],
  boutique: ["order", "shop"],
  artisan: ["quote", "showcase"],
  loisirs: ["agenda", "booking"],
  hebergement: ["stay"],
};
