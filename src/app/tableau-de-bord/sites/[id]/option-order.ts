/**
 * ORDRE DES OPTIONS dans « Modifier moi-même » (décidé le 15/12/2026) :
 * de la plus utile pour un petit commerçant (en haut) à la plus rare (en bas).
 * Pour ajouter une option : donner un nom à sa carte dans le fichier du panneau (useXxxCards),
 * puis placer ce nom ici, à la bonne hauteur. Une carte absente de cette liste ne s'affiche pas.
 */
export const OPTION_ORDER: [section: string, keys: string[]][] = [
  ["L'essentiel", [
    "menu", // menu du jour
    "notice", // fermeture exceptionnelle ou annonce
    "holidayHours", // horaires des fêtes
    "booking", "guarantee", "floor", // réservation de table (+ garantie, plan de salle)
    "reviews", // avis clients
    "googleListing", // fiche Google
    "qr", // code à scanner de la carte
    "stats", // statistiques
    "promo", // offre du moment
    "practical", // services et accès
    "order", // commande à emporter
    "gift", // cartes cadeaux
    "appointments", // prise de rendez-vous
    "assistant", "aiOffer", "voice", // assistant IA (+ packs, voix)
    "english", // site en anglais
    "printMenu", // carte à imprimer
  ]],
  ["Faire venir des clients", [
    "googleSeo", // bien sortir sur Google
    "reviewReply", // répondre aux avis Google
    "loyalty", // carte de fidélité
    "instagram", // posts Instagram
    "links", // lien en bio
    "events", // événements et soirées
    "newsletter", // newsletter et messages
    "reminders", // rappels la veille
    "birthday", // cadeau d'anniversaire
    "winback", // relance des clients absents
    "feedback", // avis privé de satisfaction
    "visitorReviews", // avis laissés sur le site
    "wheel", // roue de la chance
    "happy", // happy hour
    "news", // actualités écrites par l'IA
  ]],
  ["Embellir votre site", [
    "video", // vidéo de présentation
    "team", // notre équipe
    "festive", // décor de fêtes
    "cinema", // mode cinéma
    "beforeAfter", // avant / après
    "showcase", // vitrine
    "compose", // compose ton… / ta pizza
    "tour", // visite de la salle en photos
    "allergens", // allergènes
    "pairings", // accords mets et vins
    "languages", // espagnol, allemand, italien
    "domain", // nom de domaine
  ]],
  ["Restaurants et commerces", [
    "tonight", // il reste des tables ce soir + plat épuisé
    "waitlist", // complet ce soir
    "groups", // privatisation et groupes
    "cakes", // gâteaux sur commande
    "payTable", // payer l'addition
    "tips", // pourboires
    "shop", // mini-boutique
    "business", // commandes des entreprises
    "screen", // écran en vitrine
    "poster", // affiches et flyers
    "plans", // abonnements clients
    "ideas", // boîte à idées
  ]],
  ["Gérer votre commerce", [
    "staff", // accès employé
    "planning", // planning des employés
    "emailPro", // adresse e-mail pro
    "jobs", // offres d'emploi
    "competitors", // surveiller les concurrents
    "messages", // réponses Instagram et Facebook
    "pub", // pub Instagram du quartier
    "phone", // standard téléphonique IA
  ]],
  ["Autres métiers", [
    "agenda", // agenda en ligne (karting, activités)
    "stay", // gîte et chambres d'hôtes
    "quote", // devis avec photos
  ]],
];
