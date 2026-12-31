import { PizzaSettingsSchema } from "./pizza";
import { ComposeSettingsSchema } from "./compose";
import { z } from "zod";
import { RELIEFS } from "./colors";
import { FESTIVE_MODES, FESTIVE_ZONES } from "./festive";
import { CINEMA_INTRO_IDS } from "./cinema-intros";

/** Réglages du Mode cinéma (le haut du site devient un film au défilement). */
export const CINEMA_LOOKS = ["elegance", "energie", "magazine"] as const;
export const CINEMA_TRANSITIONS = ["auto", "rond", "rideau", "portes", "zoom", "fondu", "carte", "decoupage"] as const;
export const CINEMA_SPEEDS = ["lente", "normale", "rapide"] as const;
export const CINEMA_GIANTS = ["auto", "perso", "aucun"] as const;

/** Les styles visuels disponibles pour les sites des clients. */
export const THEMES = ["bistrot", "atelier", "terracotta", "minuit", "jardin", "riviera", "galerie", "retro"] as const;
export type ThemeName = (typeof THEMES)[number];

/** Contenu d'un site client, rempli par l'IA puis modifiable. */
export const SiteContentSchema = z.object({
  theme: z.enum(THEMES).describe("Style visuel le plus adapté au commerce et à l'ambiance demandée"),
  brand: z.object({
    name: z.string().describe("Nom du commerce, tel que donné par le client"),
    tagline: z.string().describe("Signature courte et élégante, 3 à 7 mots"),
  }),
  hero: z.object({
    eyebrow: z.string().describe("Petite ligne au-dessus du titre : métier + ville, ex. « Restaurant · Aix-en-Provence »"),
    title: z.string().describe("Grand titre d'accroche, 4 à 9 mots, concret et évocateur, sans cliché"),
    subtitle: z.string().describe("Une ou deux phrases qui donnent envie de venir"),
    cta: z.string().describe("Texte du bouton principal, ex. « Réserver une table », « Prendre rendez-vous »"),
  }),
  about: z.object({
    title: z.string(),
    paragraphs: z.array(z.string()).describe("2 paragraphes courts, chaleureux et précis, à partir des informations du client"),
  }),
  highlights: z
    .array(z.object({ title: z.string(), text: z.string() }))
    .describe("Exactement 3 points forts du commerce, tirés des informations fournies"),
  offer: z.object({
    title: z.string().describe("Titre de la section, ex. « La carte », « Nos prestations », « Nos pains »"),
    intro: z.string(),
    categories: z
      .array(
        z.object({
          name: z.string(),
          items: z.array(
            z.object({
              name: z.string(),
              description: z.string().describe("Courte description appétissante ou précise ; vide si rien à dire"),
              price: z.string().describe("Prix au format « 12 € » ; vide si le client ne l'a pas donné"),
            }),
          ),
        }),
      )
      .describe("1 à 4 catégories, avec seulement des produits ou services cités par le client"),
  }),
  hours: z
    .array(z.object({ days: z.string(), time: z.string() }))
    .describe("Horaires d'ouverture regroupés, ex. { days: « Mardi – Samedi », time: « 12h – 14h30 · 19h – 22h » }"),
  contact: z.object({
    address: z.string(),
    phone: z.string(),
    email: z.string(),
  }),
  closing: z.object({
    title: z.string().describe("Phrase d'invitation finale, courte"),
    text: z.string(),
  }),
  photos: z
    .array(z.string())
    .describe("Adresses d'images à afficher (la première en grand). Uniquement des adresses fournies dans les informations ; tableau vide sinon."),
  seo: z.object({
    title: z.string().describe("Titre pour Google, 50 à 60 caractères"),
    description: z.string().describe("Description pour Google, 140 à 160 caractères"),
  }),
});

/** Réglages gérés par le commerçant lui-même (jamais par l'IA). */
/** Vidéo d'ouverture faite par l'IA (ou envoyée par le commerçant). */
const AI_INTRO = z.object({
      status: z.enum(["pending", "ready", "error"]),
      src: z.string().max(500).default(""),
      job: z.string().max(300).default(""),
      prompt: z.string().max(2000).default(""),
      at: z.string().max(40).default(""),
      /** Mots qui s'affichent un par un pendant que la vidéo avance (« Avocat », « Steak »…). */
      labels: z.array(z.string().max(40)).max(8).optional(),
      /** Moment (0 à 1 du film) où chaque élément apparaît VRAIMENT dans la vidéo, relevé par l'IA en regardant la vidéo finie : les mots tombent pile avec l'image. Écrit seulement par le serveur. */
      marks: z.array(z.number().min(0).max(1)).max(8).optional(),
      /** Pour « Passer en Qualité max » : qualité tournée, consigne envoyée à l'IA vidéo et images de départ/arrivée (ou photo). */
      quality: z.enum(["essai", "max"]).optional(),
      veo: z.string().max(2400).optional(),
      /** Durée tournée (8 s pour un montage couche par couche, sinon 6 s). */
      secs: z.number().int().min(4).max(10).optional(),
      first: z.string().max(500).optional(),
      last: z.string().max(500).optional(),
      image: z.string().max(500).optional(),
      /** Vidéo en cours de passage en qualité max : l'essai reste affiché sur le site en attendant. */
      upgrade: z.boolean().optional(),
    });

export const SiteExtrasSchema = z.object({
  /** Menu ou plat du jour, affiché en haut du site le jour même. */
  special: z
    .object({ title: z.string().max(80), text: z.string().max(1200), date: z.string() })
    .nullable()
    .optional(),
  /** Bouton « Réserver une table » avec formulaire. */
  booking: z.object({
    enabled: z.boolean(),
    /** Garantie contre les absences : empreinte bancaire (rien n'est débité) ou acompte, montant par personne en euros.
        account = compte Stripe du restaurant (vérifié par le serveur). */
    pay: z.object({
      mode: z.enum(["aucun", "empreinte", "acompte"]),
      perPerson: z.number().min(0).max(500),
      account: z.string().max(60).optional(),
      /** Annulation par le client remboursée jusqu'à … heures avant (absent = 24, -1 = jamais). Voir pay-rule.ts. */
      refundHours: z.number().int().min(-1).max(720).optional(),
    }).optional(),
    /** Places maximum par service (midi, soir…), toutes réservations confondues. 0 ou absent = pas de limite (jury n°6). */
    maxPerService: z.number().int().min(0).max(2000).optional(),
    /** Jury-500 n°131 : au-delà de ce nombre de personnes, « Pour les groupes, appelez-nous » (absent = 8). */
    groupMax: z.number().int().min(2).max(100).optional(),
    /** Jury-500 n°205 : dernière réservation … minutes avant la fermeture du service (absent = 30). */
    lastBefore: z.number().int().min(0).max(180).optional(),
  }).optional(),
  /** Assistant IA qui répond aux visiteurs (texte et voix). */
  assistant: z.object({
    enabled: z.boolean(),
    /** Ce que le commerçant veut que l'assistant sache en plus (allergènes, parking, groupes…). */
    notes: z.string().max(3000).default(""),
    /** Voix de l'assistant au téléphone. */
    voice: z.enum(["homme", "femme"]).default("femme"),
    /** Ce que l'assistant connaît (cases à cocher). Case absente = cochée. */
    know: z.record(z.string(), z.boolean()).optional(),
  }).optional(),
  /** Plan de salle : le visiteur choisit sa table en réservant (positions en % du plan). */
  floor: z.object({
    enabled: z.boolean(),
    tables: z.array(z.object({
      id: z.string().max(20),
      label: z.string().max(20),
      seats: z.number().int().min(1).max(20),
      x: z.number().min(0).max(100),
      y: z.number().min(0).max(100),
      shape: z.enum(["rond", "carre", "long"]),
      zone: z.string().max(30).default(""),
    })).max(60),
  }).optional(),
  /** Couleurs choisies par le commerçant (par-dessus le style) et relief du fond. */
  look: z.object({
    bg: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    ink: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    accent2: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    relief: z.enum(RELIEFS).optional(),
    /** Relief créé par l'IA à la demande du commerçant (dégradés CSS vérifiés). */
    custom: z.object({ label: z.string().max(40), image: z.string().max(2000), size: z.string().max(80).optional() }).optional(),
  }).optional(),
  /** Avis clients affichés sur le site + lien pour laisser un avis Google. */
  reviews: z.object({
    /** Titre de la section choisi par le commerçant (sinon « Ils en parlent »). */
    title: z.string().max(60).optional(),
    googleUrl: z.string().max(400).default(""),
    items: z.array(z.object({ name: z.string().max(60), text: z.string().max(400), stars: z.number().int().min(1).max(5) })).max(12).default([]),
  }).optional(),
  /** Version anglaise du site (traduite une fois par l'IA, gardée). */
  translations: z.object({
    en: z.unknown().optional(), enAt: z.string().optional(), enSrc: z.string().max(40).optional(),
    es: z.unknown().optional(), esAt: z.string().optional(), esSrc: z.string().max(40).optional(),
    de: z.unknown().optional(), deAt: z.string().optional(), deSrc: z.string().max(40).optional(),
    it: z.unknown().optional(), itAt: z.string().optional(), itSrc: z.string().max(40).optional(),
  }).optional(),
  /** Commande à emporter (click & collect). */
  order: z.object({ enabled: z.boolean(), online: z.boolean().default(false), account: z.string().max(60).optional() }).optional(),
  /** Cartes cadeaux à acheter en ligne. */
  gift: z.object({ enabled: z.boolean(), amounts: z.array(z.number().int().min(10).max(500)).max(5).default([30, 50, 100]), account: z.string().max(60).optional() }).optional(),
  /** Fermeture exceptionnelle ou annonce : bandeau en haut du site (jusqu'à la date indiquée). */
  /** Bandeau du haut. closed = jury-500 n°209 : fermé du « from » au « until » → aucune réservation, rendez-vous ni commande ces jours-là. */
  notice: z.object({ text: z.string().max(200), until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), closed: z.boolean().optional() }).nullable().optional(),
  /** Carte de fidélité digitale (tampons gardés sur le téléphone du client, validés par le code du jour). */
  loyalty: z.object({ enabled: z.boolean(), goal: z.number().int().min(3).max(20).default(10), reward: z.string().max(80).default("Un café offert") }).optional(),
  /** Prise de rendez-vous (coiffeurs, instituts…). */
  appointments: z.object({
    enabled: z.boolean(),
    staff: z.array(z.string().max(30)).max(10).default([]),
    services: z.array(z.object({ name: z.string().max(60), minutes: z.number().int().min(10).max(480), price: z.string().max(20).default("") })).max(30).default([]),
    days: z.array(z.number().int().min(0).max(6)).max(7).default([2, 3, 4, 5, 6]),
    open: z.string().regex(/^[0-2]\d:[0-5]\d$/).default("09:00"),
    close: z.string().regex(/^[0-2]\d:[0-5]\d$/).default("19:00"),
  }).optional(),
  /** Restaurant complet ce jour-là : la réservation devient une liste d'attente. */
  waitlist: z.object({ fullDay: z.string().max(10).default("") }).optional(),
  /** Mini-boutique : produits à commander (retrait ou livraison). */
  shop: z.object({
    enabled: z.boolean(),
    delivery: z.boolean().default(false),
    deliveryNote: z.string().max(120).default(""),
    account: z.string().max(60).optional(),
    products: z.array(z.object({ name: z.string().max(60), price: z.string().max(20), description: z.string().max(200).default(""), photo: z.string().max(400).default("") })).max(30).default([]),
  }).optional(),
  /** Option Événements et soirées : places limitées, réservées depuis le site. */
  events: z.array(z.object({
    id: z.string().max(20),
    title: z.string().max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().max(5).default("19:00"),
    description: z.string().max(400).default(""),
    price: z.string().max(20).default(""),
    seats: z.number().int().min(0).max(2000).default(0),
    /** Billet payé en ligne (Stripe Connect du commerçant, commission SiteClic 5 %). */
    online: z.boolean().default(false),
  })).max(12).optional(),
  /** Option Agenda en ligne (karting, escape game, cours, location…) : créneaux répétés chaque semaine,
      places limitées par créneau, réservés depuis le site. */
  sessions: z.object({
    enabled: z.boolean(),
    title: z.string().max(60).default(""),
    activities: z.array(z.object({
      name: z.string().max(60),
      minutes: z.number().int().min(5).max(480),
      price: z.string().max(20).default(""),
      seats: z.number().int().min(1).max(200),
    })).max(8).default([]),
    days: z.array(z.number().int().min(0).max(6)).max(7).default([0, 3, 5, 6]),
    open: z.string().regex(/^[0-2]\d:[0-5]\d$/).default("10:00"),
    close: z.string().regex(/^[0-2]\d:[0-5]\d$/).default("19:00"),
    /** Minutes entre deux départs (ex. une session toutes les 30 min). */
    every: z.number().int().min(10).max(240).default(30),
    /** Nombre de semaines ouvertes à la réservation. */
    weeks: z.number().int().min(1).max(8).default(3),
    /** Jours fermés exceptionnellement (« 2026-12-25 »). */
    closed: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(60).default([]),
    /** Créneaux bloqués par le commerçant (privatisation…) : « 2026-12-05 14:30 ». */
    blocked: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2} [0-2]\d:[0-5]\d$/)).max(300).default([]),
  }).optional(),
  /** Compte Stripe vérifié du commerçant pour les billets (rempli par le serveur, jamais par le navigateur). */
  ticketAccount: z.string().max(60).optional(),
  /** Option Offres d'emploi : bandeau « On recrute » + candidatures. */
  jobs: z.object({
    enabled: z.boolean(),
    items: z.array(z.object({ title: z.string().max(60), kind: z.string().max(30).default(""), text: z.string().max(500).default("") })).max(6).default([]),
  }).optional(),
  /** Option Newsletter / SMS : les clients laissent leur e-mail ou téléphone. */
  newsletter: z.object({ enabled: z.boolean(), perk: z.string().max(100).default("") }).optional(),
  /** Option Allergènes : par nom de plat, les allergènes (14 allergènes officiels). */
  allergens: z.record(z.string().max(120), z.array(z.string().max(30)).max(14)).optional(),
  /** Questions fréquentes des clients (parking, animaux, groupes…), écrites par le commerçant. */
  faq: z.array(z.object({ q: z.string().max(140), a: z.string().max(700) })).max(12).optional(),
  /** Réseaux sociaux, affichés en bas du site. */
  links: z.object({ instagram: z.string().max(200), facebook: z.string().max(200), whatsapp: z.string().max(30) }).partial().optional(),
  /** Notre équipe : photo, prénom et rôle de chaque personne. */
  team: z.object({
    enabled: z.boolean(),
    members: z.array(z.object({ name: z.string().max(40), role: z.string().max(60).default(""), photo: z.string().max(400).default("") })).max(12).default([]),
  }).optional(),
  /** Avant / Après : deux photos comparées avec un curseur (coiffeurs, instituts, artisans). */
  beforeAfter: z.object({
    enabled: z.boolean(),
    items: z.array(z.object({ before: z.string().max(400), after: z.string().max(400), caption: z.string().max(80).default("") })).max(6).default([]),
  }).optional(),
  /** Vitrine (07/12/2026) : réalisations d'un artisan / paysagiste, ou biens d'une agence immobilière.
      Grandes cartes photo qui défilent de côté, filtres par catégorie, chiffres clés, fiche détaillée. Aucun coût IA. */
  showcase: z.object({
    enabled: z.boolean(),
    kind: z.enum(["realisations", "biens"]).default("realisations"),
    title: z.string().max(80).default(""),
    intro: z.string().max(240).default(""),
    stats: z.array(z.object({ value: z.string().max(12), label: z.string().max(40) })).max(4).default([]),
    items: z.array(z.object({
      title: z.string().max(70),
      cat: z.string().max(30).default(""),
      place: z.string().max(60).default(""),
      photos: z.array(z.string().max(400)).max(8).default([]),
      price: z.string().max(24).default(""),
      area: z.string().max(24).default(""),
      detail: z.string().max(80).default(""),
      text: z.string().max(600).default(""),
      tag: z.string().max(24).default(""),
    })).max(24).default([]),
  }).optional(),
  /** Offre du moment : carte mise en avant avec compte à rebours et code promo facultatif. */
  promo: z.object({
    title: z.string().max(80),
    text: z.string().max(240).default(""),
    code: z.string().max(24).default(""),
    until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }).nullable().optional(),
  /** Services et accès (terrasse, accès fauteuil, parking…) affichés dans « Infos pratiques ». */
  practical: z.object({
    items: z.array(z.string().max(60)).max(20).default([]),
    access: z.string().max(300).default(""),
  }).optional(),
  /** Horaires des fêtes et jours exceptionnels (Noël, jours fériés, congés) : priment sur les horaires habituels ce jour-là. */
  specialHours: z.array(z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().max(60),
    label: z.string().max(40).default(""),
  })).max(30).optional(),
  /** Décor de fêtes (Noël, Halloween, Pâques…) : « auto » suit le calendrier, « off » ou absent = aucun. */
  festive: z.enum(FESTIVE_MODES).optional(),
  /** Où mettre le décor : fond de la page, photo du haut, 2e photo (« La maison »), photos de la galerie. Absent = fond + haut. */
  festiveZones: z.array(z.enum(FESTIVE_ZONES)).max(4).optional(),
  /** Mode cinéma : le haut du site devient un film qui avance au défilement (photos en plein écran). */
  cinema: z.object({
    enabled: z.boolean(),
    look: z.enum(CINEMA_LOOKS).default("elegance"),
    /** Passage d'une photo à l'autre ; « auto » = celui du style (rond pour Élégance, rideau pour Énergie). */
    transition: z.enum(CINEMA_TRANSITIONS).default("auto"),
    speed: z.enum(CINEMA_SPEEDS).default("normale"),
    /** Mot géant en fond : « auto » = le mot le plus long de chaque titre, « perso » = giantText partout. */
    giant: z.enum(CINEMA_GIANTS).default("auto"),
    giantText: z.string().max(20).default(""),
    /** Intro vidéo selon le métier (burger qui s'assemble…) : « auto » = devinée, « aucune », ou une intro précise. */
    intro: z.enum(CINEMA_INTRO_IDS).default("auto"),
    /** Vidéo d'intro faite par l'IA à partir de la phrase du commerçant. Écrite seulement par le serveur. */
    aiIntro: AI_INTRO.optional(),
    /** Anciennes vidéos d'ouverture gardées (on choisit laquelle est sur le site ; supprimées seulement à la demande). Écrites seulement par le serveur. */
    library: z.array(AI_INTRO).max(12).optional(),
    /** Le film : « video » = la vidéo d'ouverture seule (les photos restent dans la galerie), « photos » = vidéo puis photos.
        Absent = « video » dès qu'il y a une vidéo d'ouverture (09/12). */
    film: z.enum(["video", "photos", "gouts"]).optional(),
    /** « Défilé des saveurs » (film = gouts) : un produit à la fois en grand, nom géant derrière, couleur de fond par produit. */
    flavors: z.array(z.object({
      name: z.string().max(40), text: z.string().max(200).default(""), price: z.string().max(20).default(""),
      photo: z.string().max(500), color: z.string().max(9).default(""),
    })).max(8).optional(),
    /** Aides à l'écriture de la description vidéo utilisées (limite liée aux crédits vidéo). Écrit seulement par le serveur. */
    writes: z.object({ day: z.string().max(10), n: z.number().int().min(0).max(999) }).optional(),
    /** Comment avance la vidéo seule : « auto » (par défaut) = présentation sur téléphone, défilement sur ordinateur ; « play » = se joue comme une vraie vidéo (fluide), « scroll » = au défilement (chaque étape joue la suite), « both » = au défilement + se joue toute seule si on ne touche à rien. */
    play: z.enum(["auto", "play", "scroll", "both"]).optional(),
    /** Une vidéo par scène (2e, 3e, 4e, 5e photo) qui avance au défilement. Écrites seulement par le serveur. */
    clips: z.array(z.string().max(500)).max(4).optional(),
  }).optional(),
  /** Option « Compose ta pizza » (pizzerias) : le visiteur compose sa pizza dans la boîte puis la commande. */
  pizza: PizzaSettingsSchema.optional(),
  /** Option « Compose ton… » adaptée au métier (burger, poké, plat, gâteau, bouquet, coupe). */
  compose: ComposeSettingsSchema.optional(),
  /** Les visiteurs peuvent laisser un avis sur le site ; le commerçant le valide avant affichage. */
  askReviews: z.boolean().optional(),
  /* ---------- Nouvelles options du 04/12/2026 ---------- */
  /** Rappels automatiques la veille (e-mail gratuit ; SMS si l'option SMS est prise). */
  reminders: z.object({ enabled: z.boolean(), sms: z.boolean().default(false) }).optional(),
  /** Gâteaux personnalisés sur commande (boulangeries, pâtisseries). */
  cakes: z.object({
    enabled: z.boolean(),
    sizes: z.array(z.object({ label: z.string().max(40), price: z.string().max(20).default("") })).max(8).default([]),
    flavors: z.array(z.string().max(40)).max(12).default([]),
    leadDays: z.number().int().min(0).max(30).default(2),
    deposit: z.number().int().min(0).max(100).default(0),
    text: z.string().max(300).default(""),
  }).optional(),
  /** Roue de la chance : le visiteur laisse son e-mail pour tenter de gagner. */
  wheel: z.object({ enabled: z.boolean(), prizes: z.array(z.string().max(40)).max(6).default([]) }).optional(),
  /** Cadeau d'anniversaire envoyé par e-mail le jour J. */
  birthday: z.object({ enabled: z.boolean(), offer: z.string().max(120).default("") }).optional(),
  /** Relance des clients qu'on n'a pas revus depuis X mois. */
  winback: z.object({ enabled: z.boolean(), months: z.number().int().min(1).max(12).default(2), offer: z.string().max(120).default("") }).optional(),
  /** Actualités (articles courts, écrits avec l'IA) : bon pour Google. */
  news: z.array(z.object({
    id: z.string().max(20), title: z.string().max(100), text: z.string().max(2500), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), photo: z.string().max(400).default(""),
  })).max(12).optional(),
  /** Référencement local : mots-clés et ville travaillés par l'IA. */
  seoLocal: z.object({ keywords: z.array(z.string().max(60)).max(12).default([]), city: z.string().max(60).default(""), at: z.string().default("") }).optional(),
  /** Privatisation et groupes : demande de devis. */
  groups: z.object({ enabled: z.boolean(), min: z.number().int().min(2).max(500).default(10), text: z.string().max(300).default("") }).optional(),
  /** Happy hour : promo affichée toute seule aux bonnes heures. */
  happy: z.object({
    enabled: z.boolean(), text: z.string().max(120).default(""),
    days: z.array(z.number().int().min(0).max(6)).max(7).default([1, 2, 3, 4, 5]),
    from: z.string().regex(/^[0-2]\d:[0-5]\d$/).default("17:00"), to: z.string().regex(/^[0-2]\d:[0-5]\d$/).default("19:00"),
  }).optional(),
  /** Écran en vitrine (télé dans la boutique). */
  screen: z.object({ enabled: z.boolean() }).optional(),
  /** Avis privé de satisfaction (code à scanner sur la table). */
  feedback: z.object({ enabled: z.boolean() }).optional(),
  /** Abonnements (panier de la semaine, pain du matin…). */
  plans: z.object({
    enabled: z.boolean(),
    items: z.array(z.object({ name: z.string().max(60), price: z.string().max(20), rhythm: z.string().max(30).default("par mois"), text: z.string().max(200).default("") })).max(6).default([]),
  }).optional(),
  /** Gîte, chambres d'hôtes : demandes de séjour (nuits). */
  stay: z.object({
    enabled: z.boolean(),
    rooms: z.array(z.object({ name: z.string().max(60), price: z.string().max(20).default(""), guests: z.number().int().min(1).max(30).default(2) })).max(10).default([]),
    minNights: z.number().int().min(1).max(30).default(1),
    text: z.string().max(300).default(""),
  }).optional(),
  /** Artisans : demande de devis avec photos. */
  quote: z.object({ enabled: z.boolean(), services: z.array(z.string().max(60)).max(12).default([]), zone: z.string().max(120).default("") }).optional(),
  /** Standard téléphonique IA : numéro attribué par SiteClic (renvoi d'appel du commerce vers ce numéro). */
  phoneAi: z.object({ enabled: z.boolean(), number: z.string().max(30).default(""), greeting: z.string().max(200).default("") }).optional(),
  /* ---------- Options du 04/12/2026 (soir) ---------- */
  /** Payer l'addition en scannant le code de la table (Stripe du commerçant, 1 % pour SiteClic). */
  payTable: z.object({ enabled: z.boolean(), tables: z.number().int().min(1).max(200).default(12) }).optional(),
  /** Pourboires en ligne pour l'équipe (3 % pour SiteClic). */
  tips: z.object({ enabled: z.boolean(), text: z.string().max(160).default("") }).optional(),
  /** Compte Stripe vérifié pour l'addition et les pourboires (rempli par le serveur, jamais par le navigateur). */
  payAccount: z.string().max(60).optional(),
  /** « Il reste des tables ce soir » : bandeau affiché seulement le jour indiqué. */
  tonight: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), text: z.string().max(160).default("") }).nullable().optional(),
  /** Plats épuisés aujourd'hui (remis automatiquement le lendemain). */
  soldOut: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), items: z.array(z.string().max(120)).max(80).default([]) }).nullable().optional(),
  /** Accords mets et vins écrits par l'IA, par nom de plat. */
  pairings: z.record(z.string().max(120), z.string().max(160)).optional(),
  /** Commandes des entreprises (plateaux repas, petits-déjeuners, buffets) avec facture. */
  business: z.object({ enabled: z.boolean(), min: z.number().int().min(1).max(500).default(5), text: z.string().max(300).default(""), delivery: z.boolean().default(true) }).optional(),
  /** Boîte à idées et petit sondage. */
  ideas: z.object({ enabled: z.boolean(), question: z.string().max(140).default(""), choices: z.array(z.string().max(60)).max(5).default([]) }).optional(),
  /** Visite de la salle en photos (entrée, salle, terrasse…). */
  tour: z.object({ enabled: z.boolean(), rooms: z.array(z.object({ name: z.string().max(40), photo: z.string().max(400) })).max(8).default([]) }).optional(),
  /** Mentions légales (obligatoires) : identité de l'entreprise, trouvée dans l'annuaire officiel au moment de la mise en ligne.
      Objet présent mais vide = le commerçant a passé l'étape (la page utilise alors le nom et l'adresse du site). */
  legal: z.object({
    company: z.string().max(160).default(""),
    form: z.string().max(80).default(""),
    siret: z.string().max(20).default(""),
    address: z.string().max(240).default(""),
    director: z.string().max(120).default(""),
  }).optional(),
  /** Vidéo de présentation : celle du commerçant (url) ou, sans url, un petit film animé fait à partir de ses photos. */
  video: z.object({
    enabled: z.boolean(),
    url: z.string().max(400).default(""),
    /** Petits clips (5 secondes environ) montés automatiquement en film. */
    clips: z.array(z.string().max(400)).max(5).default([]),
  }).optional(),
});

/** Contenu enregistré = contenu écrit par l'IA + réglages du commerçant. */
export const StoredContentSchema = SiteContentSchema.extend(SiteExtrasSchema.shape);

export type SiteContent = z.infer<typeof StoredContentSchema>;
export type SiteExtras = z.infer<typeof SiteExtrasSchema>;

/** Garde les réglages du commerçant quand l'IA réécrit le site. */
export function keepExtras(from: SiteContent, to: SiteContent): SiteContent {
  return { ...to, special: from.special, booking: from.booking, assistant: from.assistant, links: from.links, video: from.video, floor: from.floor, look: from.look, reviews: from.reviews, translations: from.translations, order: from.order, gift: from.gift, notice: from.notice, loyalty: from.loyalty, appointments: from.appointments, waitlist: from.waitlist, shop: from.shop, events: from.events, sessions: from.sessions, jobs: from.jobs, newsletter: from.newsletter, allergens: from.allergens, faq: from.faq, team: from.team, beforeAfter: from.beforeAfter, showcase: from.showcase, promo: from.promo, practical: from.practical, askReviews: from.askReviews, specialHours: from.specialHours, festive: from.festive, festiveZones: from.festiveZones, cinema: from.cinema, pizza: from.pizza, compose: from.compose,
    reminders: from.reminders, cakes: from.cakes, wheel: from.wheel, birthday: from.birthday, winback: from.winback, news: from.news, seoLocal: from.seoLocal, groups: from.groups, happy: from.happy, screen: from.screen, feedback: from.feedback, plans: from.plans, stay: from.stay, quote: from.quote, phoneAi: from.phoneAi, ticketAccount: from.ticketAccount,
    payTable: from.payTable, tips: from.tips, payAccount: from.payAccount, tonight: from.tonight, soldOut: from.soldOut, pairings: from.pairings, business: from.business, ideas: from.ideas, tour: from.tour, legal: from.legal };
}

/** Questions fréquentes complètes (question et réponse remplies). */
export function faqItems(c: SiteContent) {
  return (c.faq ?? []).filter((f) => f.q.trim() && f.a.trim());
}

/** Le formulaire de réservation est-il proposé ? (par défaut : oui si le bouton principal parle de réserver) */
export function bookingEnabled(c: SiteContent) {
  return c.booking?.enabled ?? /r[ée]serv/i.test(c.hero.cta);
}

/** Le menu du jour est-il encore d'actualité ? (affiché pendant 20 h) */
export function specialIsFresh(c: SiteContent, now = Date.now()) {
  if (!c.special?.text.trim()) return false;
  const t = Date.parse(c.special.date);
  return Number.isFinite(t) && now - t < 20 * 3600 * 1000;
}

/** Réponses du questionnaire de création. */
export const BriefSchema = z.object({
  trade: z.string().min(1).max(60),
  name: z.string().min(1).max(80),
  city: z.string().max(80).default(""),
  address: z.string().max(160).default(""),
  phone: z.string().max(40).default(""),
  email: z.string().max(120).default(""),
  offer: z.string().min(1).max(3000),
  hours: z.string().max(600).default(""),
  story: z.string().max(1500).default(""),
  mood: z.string().max(40).default(""),
  // Détails facultatifs (questionnaire « Plus de détails »)
  specialties: z.string().max(1500).default(""),
  // Cases à écrire librement (anciennement des choix à cocher : un ancien brouillon peut encore envoyer une liste).
  services: z.preprocess((v) => (Array.isArray(v) ? v.join("\n") : v), z.string().max(1500)).default(""),
  payments: z.preprocess((v) => (Array.isArray(v) ? v.join("\n") : v), z.string().max(600)).default(""),
  audience: z.string().max(600).default(""),
  since: z.string().max(300).default(""),
  languages: z.string().max(400).default(""),
  instagram: z.string().max(200).default(""),
  facebook: z.string().max(200).default(""),
  // Vidéo de présentation : "non", "auto" (film fait par SiteClic avec les photos et videoClips) ou "perso" (videoUrl envoyée)
  video: z.enum(["non", "auto", "perso"]).default("non"),
  videoUrl: z.string().max(400).default(""),
  videoClips: z.array(z.string().max(400)).max(5).default([]),
  // Photos envoyées pendant le questionnaire (la première s'affiche en grand)
  photos: z.array(z.string().max(400)).max(6).default([]),
});

export type Brief = z.infer<typeof BriefSchema>;

/** Lit un contenu enregistré (les anciens sites n'ont pas encore de photos). */
export function parseStoredContent(raw: unknown): SiteContent | null {
  if (!raw || typeof raw !== "object") return null;
  const r = StoredContentSchema.safeParse({ photos: [], ...(raw as object) });
  return r.success ? r.data : null;
}

/** Transforme « @moncompte » ou une adresse incomplète en lien Instagram / Facebook. */
export function socialUrl(kind: "instagram" | "facebook", raw: string | undefined) {
  const v = (raw ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (/^(www\.)?(instagram|facebook)\.com\//i.test(v)) return `https://${v.replace(/^www\./i, "")}`;
  const handle = v.replace(/^@/, "").replace(/[^\w.-]/g, "");
  return handle ? `https://${kind}.com/${handle}` : null;
}

/** Adresse d'une vidéo hébergée chez nous (on n'accepte que celles-là). */
export function isOwnVideo(url: string) {
  return /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/videos\/[\w./-]+$/.test(url);
}

export type FloorTable = NonNullable<SiteContent["floor"]>["tables"][number];

/** Prix lu dans le texte de la carte (« 12 € », « 12,50€ », « 9.90 ») → centimes, ou null. */
export function priceCents(price: string): number | null {
  const m = price.replace(/\s/g, "").match(/(\d+(?:[.,]\d{1,2})?)/);
  if (!m) return null;
  const v = Math.round(parseFloat(m[1].replace(",", ".")) * 100);
  return v > 0 && v < 100000 ? v : null;
}

/** Les 14 allergènes à déclarer (règlement européen INCO). */
export const ALLERGENS = ["Gluten", "Crustacés", "Œufs", "Poissons", "Arachides", "Soja", "Lait", "Fruits à coque", "Céleri", "Moutarde", "Sésame", "Sulfites", "Lupin", "Mollusques"] as const;

/** Services proposés au choix dans « Services et accès ». */
export const PRACTICAL = ["Terrasse", "Accès fauteuil roulant", "Parking gratuit", "Wi-Fi gratuit", "Climatisation", "Animaux bienvenus", "Carte bancaire", "Sans contact", "Tickets restaurant", "Chèques vacances", "Espèces", "Menu enfant", "Options végétariennes", "Sans gluten possible", "Privatisation", "Livraison", "À emporter", "Chaise haute", "Groupes bienvenus", "Ouvert le dimanche"] as const;

/** L'offre du moment est-elle encore valable aujourd'hui ? */
export function promoLive(c: SiteContent, today: string) {
  return c.promo?.title.trim() && c.promo.until >= today ? c.promo : null;
}

/** Horaires exceptionnels à venir (aujourd'hui compris), triés, sur les `days` prochains jours. */
export function upcomingSpecialHours(c: SiteContent, today: string, days = 60) {
  const end = new Date(Date.parse(`${today}T12:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
  return (c.specialHours ?? [])
    .filter((h) => h.date >= today && h.date <= end && h.time.trim())
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Plats épuisés aujourd'hui (liste vide si la date est passée). */
export function soldOutToday(c: SiteContent, today: string) {
  return c.soldOut && c.soldOut.date === today ? c.soldOut.items : [];
}

/** Jury-500 n°209 : le commerce a dit « Fermé » (congés, fermeture exceptionnelle) pour ce jour-là. */
export function closedOn(c: Pick<SiteContent, "notice">, day: string) {
  const n = c.notice;
  return Boolean(n?.closed && n.text && day >= (n.from ?? "0000-00-00") && (!n.until || day <= n.until));
}
