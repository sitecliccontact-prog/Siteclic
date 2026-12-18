/* Informations légales de SiteClic. À compléter une seule fois ici quand l'entreprise est immatriculée
   (nom de l'entreprise, forme, SIRET, adresse) : toutes les pages légales se mettent à jour. */
export const LEGAL = {
  brand: "SiteClic",
  company: "", // ex. « SiteClic, entreprise individuelle de Prénom Nom »
  siret: "", // ex. « 123 456 789 00012 »
  address: "", // adresse du siège
  email: "siteclic.contact@gmail.com",
  updated: "17 décembre 2026",
  /** Version des conditions acceptée au paiement ET avec le bouton « J'accepte » de l'espace commerçant
      (à changer à chaque modification des CGV : chaque compte devra ré-accepter une fois). */
  cgvVersion: "18 décembre 2026 (v3)",
  /** Micro-entreprise en franchise de TVA : laisser tel quel. Si l'entreprise passe à la TVA, remplacer par "". */
  vatNote: "TVA non applicable, article 293 B du Code général des impôts.",
  /** Ville du tribunal compétent (celle du siège), ex. « Toulon ». */
  court: "",
  /** Médiateur de la consommation (nom + site), à choisir avant les premières ventes, ex. « CM2C, www.cm2c.net ». */
  mediator: "",
};

export const LEGAL_PENDING = "en cours d'immatriculation";
