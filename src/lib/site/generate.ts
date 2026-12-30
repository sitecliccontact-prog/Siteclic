import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { after } from "next/server";
import { logIncident } from "@/lib/incidents";
import { CINEMA_GIANTS, CINEMA_LOOKS, CINEMA_SPEEDS, CINEMA_TRANSITIONS, SiteContentSchema, bookingEnabled, type Brief, type SiteContent } from "./schema";
import type { ImportedSite } from "./importer";
import type { PreparedPhoto } from "./import-photos";
import { FESTIVE_MODES } from "./festive";
import { CINEMA_INTRO_IDS } from "./cinema-intros";

const WRITING_RULES = `Le site doit ressembler au travail d'une vraie agence, jamais à un texte généré par une machine :
- Ton concret, chaleureux, précis. Phrases courtes. Pas de superlatifs creux (« exceptionnel », « inoubliable », « passion », « savoir-faire unique », « au cœur de »), pas d'emojis, pas de points d'exclamation en série.
- Utilise les détails réels du commerce (produits, quartier, histoire) plutôt que des généralités.
- N'invente jamais de faits vérifiables : pas de prix, d'horaires, d'adresse, de téléphone, de récompenses, d'avis clients ou de chiffres absents des informations. Si une information manque, laisse le champ vide ("") plutôt que de l'inventer.
- Écris en français, vouvoiement pour s'adresser aux visiteurs.

Exigences de qualité (le site doit être digne d'une agence parisienne) :
- Titre d'accueil (hero.title) : 4 à 9 mots, une idée forte et propre à CE commerce, jamais une formule passe-partout (« Bienvenue chez… », « Une expérience unique », « L'art de… »).
- Sous-titre : 1 à 2 phrases concrètes (ce qu'on y trouve, où, pour qui).
- eyebrow : le métier et la ville en langage normal (« Boulangerie à Bandol »), sans majuscules partout ni point au milieu.
- about.title : une phrase courte et incarnée ; about.paragraphs : 2 ou 3 paragraphes, le premier est une phrase d'accroche marquante (il s'affiche en grand), les suivants donnent des détails vrais.
- highlights : 3 ou 4 points forts courts et spécifiques (titre de 1 à 3 mots, texte d'une phrase). Pas de banalités (« Accueil chaleureux », « Qualité »).
- Offre : regroupe en catégories claires ; noms des produits tels quels, descriptions courtes et appétissantes seulement si l'information existe.
- Horaires : lignes regroupées et lisibles (« Mardi – Samedi » / « 12h – 14h · 19h – 22h »), « Fermé » pour les jours de fermeture.
- closing : une invitation courte et naturelle, adaptée au métier (réserver, passer, appeler).
- cta : 2 à 3 mots, verbe d'action adapté (« Réserver une table », « Prendre rendez-vous », « Nous appeler »).
- seo : titre « Nom – métier à Ville » et description utile de 140 à 160 caractères.

Principes de design (deux commerces du même métier ne doivent jamais avoir le même site) :
- Avant d'écrire, trouve LE détail que seul ce commerce peut dire (un produit, un geste, une heure, un lieu, une matière) : il porte le titre d'accueil. Si le titre irait aussi au concurrent d'en face, change-le.
- Une seule audace, le titre d'accueil ; tout le reste est calme et utile. Chaque partie dit une chose nouvelle : ne répète pas la même idée dans le titre, l'histoire et les points forts.
- Évite les tournures qui trahissent une machine : « Plus qu'un…, un… », « Pas de…, juste… », « Ici, … », séries de trois adjectifs ou de trois phrases du même moule, tirets longs, titres en deux mots suivis d'un point.
- Mets le nombre d'éléments qu'il y a vraiment à dire : 3 points forts solides valent mieux que 4 dont un creux.
- Mots simples du client, pas ceux du marketing. Un bouton dit exactement ce qui se passe quand on le touche.

Thèmes visuels possibles :
- bistrot : vert profond et crème, typographie classique. Restaurants traditionnels, bistrots, caves, épiceries fines.
- atelier : blanc et noir, très graphique et moderne. Coiffeurs, barbiers, boutiques de créateurs, concept stores.
- terracotta : tons chauds ocre et sable. Boulangeries, pâtisseries, cuisine du sud, cafés chaleureux.
- minuit : bleu nuit et or, élégant et feutré. Restaurants gastronomiques, bars à cocktails, instituts de beauté haut de gamme.
- jardin : vert sauge et ivoire, doux et naturel. Fleuristes, bien-être, salons de thé, produits bio.
- riviera : blanc chaux et bleu mer, lumineux. Restaurants de bord de mer, poissonneries, hôtels, cuisine méditerranéenne.
- galerie : blanc et noir très épuré, typographie fine, beaucoup d'espace. Créateurs, galeries, architectes, boutiques design, cafés de spécialité.
- retro : crème et bordeaux, esprit brasserie d'antan. Brasseries, bouchons, bars à vin, pizzerias, crêperies.

Choisis le thème d'après ce que ce commerce a de particulier (lieu, clientèle, produits, ambiance demandée), pas par réflexe d'après le métier : les métiers cités sont des exemples. S'il y a des photos, il s'accorde à leurs couleurs et à leur ambiance, sans les contredire.`;

export class GenerationError extends Error {}

type UserContent = string | Anthropic.Beta.Messages.BetaContentBlockParam[];

type Effort = "low" | "medium" | "high";

/* Coût : la création (rare) utilise le modèle le plus fort ; les modifications (fréquentes) un modèle 2 fois moins cher. */
type Tier = "fort" | "eco";

export async function ask<T extends z.ZodType>(schema: T, system: string, user: UserContent, effort: Effort = "medium", tier: Tier = "fort"): Promise<z.infer<T>> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new GenerationError("La clé de l'IA n'est pas encore configurée.");
  }
  const client = new Anthropic();
  const model = tier === "fort"
    ? { model: "claude-opus-5-5", betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
    : { model: "claude-sonnet-5-5" };
  try {
    const response = await client.beta.messages.parse({
      ...model,
      max_tokens: 16000,
      output_config: { effort, format: betaZodOutputFormat(schema) },
      // Consignes mises en cache : la 2e modification dans les 5 minutes paie ces consignes 10 fois moins cher.
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: user }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      throw new GenerationError("L'IA n'a pas pu traiter cette demande. Reformulez et réessayez.");
    }
    return response.parsed_output as z.infer<T>;
  } catch (err) {
    // Schéma trop gros pour la sortie structurée (« compiled grammar is too large ») :
    // on redemande la même chose en JSON libre, vérifié ensuite par le schéma. La modification marche quand même.
    if (!(err instanceof Anthropic.APIError && err.status === 400 && /grammar|schema/i.test(String(err.message)))) throw err;
    console.error("Sortie structurée refusée, repli en JSON libre", err.message);
    return askJson(client, model, schema, system, user, effort);
  }
}

async function askJson<T extends z.ZodType>(
  client: Anthropic, model: object, schema: T, system: string, user: UserContent, effort: Effort,
): Promise<z.infer<T>> {
  const shape = JSON.stringify(z.toJSONSchema(schema));
  const response = await client.beta.messages.create({
    ...(model as { model: string }),
    max_tokens: 16000,
    output_config: { effort },
    system: `${system}\n\nRéponds UNIQUEMENT avec un objet JSON valide (sans texte autour, sans bloc de code) qui respecte ce schéma JSON :\n${shape}`,
    messages: [{ role: "user", content: user }],
  });
  const text = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  let data: unknown = null;
  try { data = JSON.parse(text.slice(start, end + 1)); } catch { /* vérifié juste après */ }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new GenerationError("L'IA n'a pas pu traiter cette demande. Réessayez dans un instant.");
  return parsed.data as z.infer<T>;
}

/* ---------- Étape 2 : créer un site à partir du questionnaire ---------- */

function briefToText(b: Brief) {
  const lines = [
    `Métier : ${b.trade}`,
    `Nom du commerce : ${b.name}`,
    b.city && `Ville : ${b.city}`,
    b.address && `Adresse : ${b.address}`,
    b.phone && `Téléphone : ${b.phone}`,
    b.email && `E-mail : ${b.email}`,
    `Ce que nous proposons (avec prix si donnés) :\n${b.offer}`,
    b.hours && `Horaires :\n${b.hours}`,
    b.story && `Notre histoire / ce qui nous rend différents :\n${b.story}`,
    b.specialties && `Nos spécialités / produits phares :\n${b.specialties}`,
    b.since && `Ouvert depuis : ${b.since}`,
    b.audience && `Notre clientèle : ${b.audience}`,
    b.services.trim() && `Services :\n${b.services.trim()}`,
    b.payments.trim() && `Moyens de paiement acceptés :\n${b.payments.trim()}`,
    b.languages && `Langues parlées : ${b.languages}`,
    b.mood && `Ambiance souhaitée pour le site : ${b.mood}`,
  ];
  return lines.filter(Boolean).join("\n\n");
}

export async function generateSiteContent(brief: Brief): Promise<SiteContent> {
  const content = await ask(
    SiteContentSchema,
    `Tu es directeur de création dans une agence web haut de gamme. Tu écris le contenu du site d'un commerce de proximité à partir des réponses de son propriétaire.\n\n${WRITING_RULES}\n\nTu peux reformuler et mettre en valeur ce que le client a écrit, corriger l'orthographe et regrouper les horaires proprement. Tiens compte de l'ambiance souhaitée. Sers-toi des détails facultatifs quand ils sont donnés : mets les spécialités en avant (points forts, carte), et glisse naturellement les services utiles (terrasse, à emporter, livraison, paiements, langues…) dans les points forts ou les textes, sans en faire une liste. Aucune photo n'est fournie : photos doit être un tableau vide.`,
    `Voici les réponses du propriétaire. Écris le contenu complet de son site.\n\n<reponses>\n${briefToText(brief)}\n</reponses>`,
    "high",
  );
  return { ...content, photos: [] };
}

/* ---------- Étape 3 : améliorer un site existant ---------- */

export async function generateFromImport(site: ImportedSite, photos: PreparedPhoto[]): Promise<SiteContent> {
  const pages = site.pages.map((p) => `<page url="${p.url}">\n${p.text}\n</page>`).join("\n\n");
  const blocks: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  photos.forEach((p, i) => {
    blocks.push({ type: "text", text: `Photo n°${i + 1} (${p.width}×${p.height}) : ${p.url}` });
    blocks.push({ type: "image", source: { type: "base64", media_type: "image/webp", data: p.data.toString("base64") } });
  });
  blocks.push({
    type: "text",
    text: `Voici le contenu du site actuel (${site.url}).\n\nTitre : ${site.title}\nDescription : ${site.description}\n\n${pages}\n\n${photos.length ? `Les ${photos.length} photos ci-dessus viennent de ce site.` : "Aucune photo exploitable n'a été trouvée."}`,
  });
  const content = await ask(
    SiteContentSchema,
    `Tu es directeur de création dans une agence web haut de gamme. Un commerçant te confie son site actuel, vieillissant. Tu en fais une version moderne et élégante, en gardant fidèlement ses informations réelles.\n\n${WRITING_RULES}\n\nRègles pour la reprise :
- Reprends exactement les faits du site actuel : nom, adresse, téléphone, e-mail, horaires, produits, services et prix. Ne change aucun prix ni horaire.
- Réécris les textes pour qu'ils soient plus clairs et plus engageants, sans rien inventer.
- Ignore les mentions légales, cookies, menus de navigation et textes techniques.
- Si la page appartient à une chaîne ou une enseigne à plusieurs adresses, ne décris que CE commerce-ci (son adresse, ses horaires, son téléphone) et ignore les autres boutiques.
- Photos : regarde chaque photo. Garde seulement les belles photos du lieu, des produits, des plats ou de l'équipe, nettes et bien cadrées. Exclus toute image qui contient du texte, des prix, des chiffres, un logo, une affiche, une promotion, un menu photographié, un plan, une capture d'écran ou un montage, ainsi que les images floues ou sombres. Mets en premier la plus belle photo d'ambiance au format paysage (elle s'affiche en très grand en haut du site), puis 2 à 6 autres variées. Recopie les adresses exactement. Tableau vide si aucune ne convient.`,
    blocks,
    "high",
  );
  const allowed = new Set(photos.map((p) => p.url));
  return { ...content, photos: [...new Set(content.photos.filter((u) => allowed.has(u)))].slice(0, 7) };
}

/* ---------- Créer un site à partir de photos (vitrine, carte, plats) ---------- */

export async function generateFromPhotos(urls: string[], note: string): Promise<SiteContent> {
  const blocks: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  urls.forEach((url, i) => {
    blocks.push({ type: "text", text: `Photo n°${i + 1} : ${url}` });
    blocks.push({ type: "image", source: { type: "url", url } });
  });
  blocks.push({ type: "text", text: `Voici ${urls.length} photo(s) prises par le commerçant.${note ? `\n\nCe qu'il ajoute : ${note}` : ""}\n\nCrée tout le contenu de son site.` });
  const content = await ask(
    SiteContentSchema,
    `Tu es directeur de création dans une agence web haut de gamme. Un commerçant n'a pas le temps d'écrire : il photographie sa vitrine, sa carte ou son menu, ses produits. Tu lis attentivement chaque photo et tu en fais un site élégant.\n\n${WRITING_RULES}\n\nRègles pour les photos :
- Lis tout le texte visible : nom de l'enseigne, métier, plats et prix d'une carte ou d'une ardoise, horaires sur la porte, téléphone, adresse, réseaux sociaux. Recopie les prix et horaires exactement.
- N'invente aucun fait (prix, horaire, adresse, téléphone). Ce qui n'est pas lisible reste vide. Le nom du commerce est celui de l'enseigne ou celui donné par le commerçant.
- Si la carte ou les prix ne sont pas visibles, fais une offre courte et générale fidèle au métier, sans prix.
- Photos à afficher sur le site : seulement les belles photos du lieu, de la vitrine, des plats ou des produits, nettes. Jamais une photo de carte, de menu, d'ardoise, de texte ou de prix. Mets en premier la plus belle (elle s'affiche en grand en haut). Recopie les adresses exactement. Tableau vide si aucune ne convient.`,
    blocks,
    "high",
  );
  const allowed = new Set(urls);
  return { ...content, photos: content.photos.filter((u) => allowed.has(u)) };
}

/* ---------- Étape 4 : modifier un site en écrivant à l'IA ---------- */

const n = <T extends z.ZodType>(t: T, why: string) => t.nullable().describe(why);

/* Réglages du site que l'IA peut aussi changer quand on le lui demande (null = on n'y touche pas). */
const SettingsSchema = z.object({
  reviews: n(z.object({
    title: z.string().describe("Titre de la section des avis s'il est demandé, sinon \"\""),
    items: z.array(z.object({
      name: z.string().describe("Prénom et initiale tels que donnés, ex. « Lucas C. »"),
      text: z.string().describe("Texte de l'avis recopié mot pour mot, sans guillemets autour"),
      stars: z.number().int().describe("Note de 1 à 5 (5 si non précisée)"),
    })),
  }), "Avis clients. null si la demande ne concerne pas les avis. Sinon la liste COMPLÈTE après la modification (avis déjà présents + ajoutés − retirés)."),
  faq: n(z.array(z.object({ q: z.string(), a: z.string() })),
    "Questions fréquentes. null si la demande n'en parle pas. Sinon la liste COMPLÈTE après la modification (questions déjà présentes + ajoutées − retirées)."),
  links: n(z.object({ instagram: z.string(), facebook: z.string(), whatsapp: z.string() }),
    "Réseaux sociaux (adresse Instagram, adresse Facebook, numéro WhatsApp). null si la demande n'en parle pas ; sinon les 3, en recopiant ceux qui ne changent pas (\"\" si aucun)."),
  booking: n(z.boolean(), "Formulaire « Réserver une table » : true pour l'activer, false pour le retirer, null si la demande n'en parle pas."),
  special: n(z.object({ title: z.string(), text: z.string() }),
    "Menu ou plat du jour affiché en haut du site aujourd'hui seulement (titre ex. « Plat du jour », texte avec le prix). text \"\" pour le retirer. null si la demande n'en parle pas."),
  notice: n(z.object({ text: z.string(), until: z.string().describe("Date de fin AAAA-MM-JJ, ou \"\"") }),
    "Bandeau d'annonce en haut du site (fermeture exceptionnelle, congés, travaux, nouveauté). text \"\" pour le retirer. null si la demande n'en parle pas."),
  specialHours: n(z.array(z.object({
    date: z.string().describe("Jour concerné AAAA-MM-JJ"),
    time: z.string().describe("« Fermé » ou les heures, ex. « 9h – 16h »"),
    label: z.string().describe("Nom du jour s'il y en a un, ex. « Noël », « Jour de l'an », sinon \"\""),
  })), "Horaires des fêtes et jours exceptionnels (un jour précis). null si la demande n'en parle pas. Sinon la liste COMPLÈTE après la modification (jours déjà présents + ajoutés − retirés)."),
  festive: n(z.enum(FESTIVE_MODES), "Décor de fêtes sur le site (neige et Père Noël, citrouilles d'Halloween, œufs de Pâques, cœurs, feux d'artifice…). « auto » = change tout seul selon la fête du moment ; « off » = aucun décor ; sinon le décor demandé. null si la demande ne parle pas de décor."),
  cinema: n(z.object({
    enabled: z.boolean(),
    look: z.enum(CINEMA_LOOKS),
    transition: z.enum(CINEMA_TRANSITIONS),
    speed: z.enum(CINEMA_SPEEDS),
    giant: z.enum(CINEMA_GIANTS),
    giantText: z.string().describe("Le mot géant choisi (giant « perso »), sinon \"\""),
    intro: z.enum(CINEMA_INTRO_IDS).describe("Intro vidéo selon le métier : \"auto\" (devinée), \"aucune\", ou burger, pizza, boulangerie, patisserie, cafe, vin, fleuriste, restaurant"),
  }), "Mode cinéma (le haut du site devient un film : photos en plein écran qui défilent avec effets). null si la demande n'en parle pas ; sinon TOUS les réglages, en recopiant ceux qui ne changent pas."),
});

/* Deux appels séparés (un seul schéma géant dépasse la limite de l'API) :
   1) le contenu du site (textes, carte, horaires…), comme avant ;
   2) seulement si la demande en parle : les réglages (avis, FAQ, réseaux, réservation, plat du jour, bandeau). */
/* Coût : l'IA ne renvoie QUE les parties du site qui changent (null = on n'y touche pas).
   Avant, elle réécrivait tout le site à chaque demande (≈ 10 fois plus de texte à payer). */
const SECTIONS = Object.keys(SiteContentSchema.shape) as (keyof SiteContent & keyof typeof SiteContentSchema.shape)[];
const ChangesSchema = z.object(
  Object.fromEntries(
    SECTIONS.map((k) => [k, SiteContentSchema.shape[k].nullable().describe(`Partie « ${k} » ENTIÈRE après modification, ou null si la demande n'y touche pas`)]),
  ) as { [K in keyof typeof SiteContentSchema.shape]: z.ZodNullable<(typeof SiteContentSchema.shape)[K]> },
);
const EditSchema = z.object({
  reply: z.string().describe("Réponse courte au commerçant (1 à 2 phrases, vouvoiement) qui dit ce qui a été changé dans les textes, ou ce qu'il doit faire lui-même"),
  changes: ChangesSchema.describe("Seulement les parties modifiées ; null pour toutes les autres"),
});

/** Applique les seules parties renvoyées par l'IA sur le site actuel. */
function applyChanges(current: SiteContent, changes: z.infer<typeof ChangesSchema>): z.infer<typeof SiteContentSchema> {
  const base = SiteContentSchema.parse(current);
  const out = { ...base } as Record<string, unknown>;
  for (const k of SECTIONS) if (changes[k] !== null && changes[k] !== undefined) out[k] = changes[k];
  return out as z.infer<typeof SiteContentSchema>;
}

const SettingsEditSchema = SettingsSchema.extend({
  reply: z.string().describe("Écrit en dernier : 1 phrase au commerçant (vouvoiement) qui dit ce qui a été ajouté ou changé dans ces sections, ou \"\" si rien"),
});

/** La demande parle-t-elle d'une section réglable ? (sinon on n'appelle pas l'IA des réglages : pas de coût en plus) */
const SETTINGS_ASK = /intro|vid[ée]o|lent|rapide|passage|transition|mot g[ée]ant|en g[ée]ant|effet|avis|t[ée]moign|parlent de nous|en parlent|questions?|\bfaq\b|instagram|facebook|whatsapp|r[ée]seaux|r[ée]serv|plat du jour|menu du jour|ferm[ée]|fermeture|cong[ée]s|vacances|annonce|bandeau|f[êe]tes|f[ée]ri[ée]|no[ëe]l|r[ée]veillon|nouvel an|jour de l'an|exceptionnel|d[ée]cor|halloween|citrouille|p[âa]ques|valentin|p[èe]re no[ëe]l|neige|f[êe]te des m[èe]res|14 juillet|feux? d'artifice|cin[ée]ma|anim[ée]|film|grande agence|luxe|magazine|grandi/i;

/** Ce que l'IA du contenu voit : sans les réglages (gérés à part) ni les grosses données techniques. */
function forAi(c: SiteContent) {
  const { translations: _t, floor: _f, look: _l, allergens: _a, faq: _q, reviews: _r, showcase: _s, ...rest } = c;
  void _t; void _f; void _l; void _a; void _q; void _r; void _s;
  return rest;
}

const clip = (v: string, max: number) => v.trim().slice(0, max);

/** Transforme les réglages demandés à l'IA en réglages enregistrables (vérifiés et bornés). */
function settingsPatch(current: SiteContent, s: z.infer<typeof SettingsSchema>): Partial<SiteContent> {
  const patch: Partial<SiteContent> = {};
  if (s.reviews) {
    const title = clip(s.reviews.title, 60) || current.reviews?.title;
    patch.reviews = {
      ...(title ? { title } : {}),
      googleUrl: current.reviews?.googleUrl ?? "",
      items: s.reviews.items
        .map((r) => ({ name: clip(r.name, 60), text: r.text.trim().replace(/^[«"“\s]+|[»"”\s]+$/g, "").slice(0, 400), stars: Math.min(5, Math.max(1, Math.round(r.stars) || 5)) }))
        .filter((r) => r.name && r.text)
        .slice(0, 12),
    };
  }
  if (s.faq) patch.faq = s.faq.map((f) => ({ q: clip(f.q, 140), a: clip(f.a, 700) })).filter((f) => f.q).slice(0, 12);
  if (s.links) {
    const url = (v: string) => (v = clip(v, 200)) && !/^https?:\/\//.test(v) && /\./.test(v) ? `https://${v}` : v;
    patch.links = { instagram: url(s.links.instagram), facebook: url(s.links.facebook), whatsapp: clip(s.links.whatsapp, 30) };
  }
  if (s.booking !== null) patch.booking = { ...current.booking, enabled: s.booking };
  if (s.special) {
    patch.special = s.special.text.trim()
      ? { title: clip(s.special.title, 80) || "Menu du jour", text: clip(s.special.text, 1200), date: new Date().toISOString() }
      : null;
  }
  if (s.notice) {
    const until = /^\d{4}-\d{2}-\d{2}$/.test(s.notice.until) ? s.notice.until : undefined;
    patch.notice = s.notice.text.trim() ? { text: clip(s.notice.text, 200), ...(until ? { until } : {}) } : null;
  }
  if (s.specialHours) {
    const seen = new Set<string>();
    patch.specialHours = s.specialHours
      .filter((h) => /^\d{4}-\d{2}-\d{2}$/.test(h.date) && h.time.trim() && !seen.has(h.date) && seen.add(h.date))
      .map((h) => ({ date: h.date, time: clip(h.time, 60), label: clip(h.label, 40) }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 30);
  }
  if (s.festive && (FESTIVE_MODES as readonly string[]).includes(s.festive)) patch.festive = s.festive;
  if (s.cinema) {
    const word = clip(s.cinema.giantText.replace(/\s+/g, " ").trim(), 20);
    patch.cinema = { ...s.cinema, giant: s.cinema.giant === "perso" && !word ? "auto" : s.cinema.giant, giantText: word, aiIntro: current.cinema?.aiIntro, library: current.cinema?.library, clips: current.cinema?.clips, film: current.cinema?.film, flavors: current.cinema?.flavors, play: current.cinema?.play, writes: current.cinema?.writes };
  }
  return patch;
}

/** Photos envoyées par les clients (hébergées chez nous) : l'IA peut les regarder. */
function isOwnPhoto(url: string) {
  return /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/photos\//.test(url);
}

async function editSettings(current: SiteContent, instruction: string, shot: Anthropic.Beta.Messages.BetaContentBlockParam[]) {
  const existing = {
    reviews: { title: current.reviews?.title ?? "", items: current.reviews?.items ?? [] },
    faq: current.faq ?? [],
    links: { instagram: "", facebook: "", whatsapp: "", ...current.links },
    booking: bookingEnabled(current),
    special: current.special ?? null,
    notice: current.notice ?? null,
    specialHours: current.specialHours ?? [],
    festive: current.festive ?? "off",
    cinema: current.cinema ?? { enabled: false, look: "elegance", transition: "auto", speed: "normale", giant: "auto", giantText: "", intro: "auto" },
  };
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  return ask(
    SettingsEditSchema,
    `Tu es l'assistant de SiteClic. Le site d'un commerçant a des sections réglables. Tu reçois leur état actuel et sa demande. Chaque champ vaut null si la demande n'en parle pas ; sinon remplis-le :
- reviews : avis clients (affichés sous « Ils en parlent »). Avis, témoignages, section « Ils parlent de nous ». Recopie chaque avis et chaque nom mot pour mot, 5 étoiles si la note n'est pas donnée. Titre demandé → title, sinon "".
- faq : questions fréquentes. Questions/réponses données, ou infos pratiques à présenter ainsi (parking, terrasse, animaux, menu enfant, prix moyen…). Question courte terminée par « ? », réponse claire au vouvoiement, fidèle à ce qu'il écrit.
- links : Instagram, Facebook, WhatsApp (recopie ceux qui ne changent pas).
- booking : true pour activer le formulaire « Réserver une table », false pour le retirer.
- special : plat ou menu du jour, valable aujourd'hui seulement (text "" pour le retirer).
- notice : bandeau en haut du site (fermeture exceptionnelle, congés, annonce) ; until = date de fin AAAA-MM-JJ si donnée, sinon "" ; text "" pour le retirer.
- specialHours : horaires d'un jour précis (Noël, jour férié, réveillon, fermeture un jour donné). Aujourd'hui = ${today} : une date sans année = la prochaine à venir. Pour une période de congés de plusieurs jours, utilise plutôt notice.
- cinema : mode cinéma, effet « site de grande agence » où les photos passent en plein écran au défilement. « Fais un site animé comme une pub », « mode cinéma » → enabled true ; « enlève l'effet cinéma » → enabled false. look : "elegance" (doux, chic), "energie" (repères d'écran, capitales : burger, bar, sport) ou "magazine" (page claire façon magazine, photo glissée dans un grand mot, petites photos dans la phrase). transition : "rond" (la photo s'ouvre en rond, comme une loupe), "rideau" (rideau de lumière), "portes" (deux panneaux qui s'écartent), "zoom" (on plonge dans la photo), "fondu", "carte" (la photo part d'une petite carte et grandit jusqu'à remplir l'écran), "decoupage" (la photo arrive en bandes découpées), ou "auto". speed : « plus lent » → "lente", « plus rapide » → "rapide". giant : le grand mot en contour derrière les titres ; « mets BURGER en géant » → "perso" + giantText "BURGER" ; « enlève le grand mot » → "aucun". intro : la petite vidéo d'ouverture selon le métier ; « enlève la vidéo d'intro » → "aucune".
- festive : décor de fêtes (Noël, Nouvel An, Saint-Valentin, Pâques, fête des mères, 14 juillet, Halloween). « Mets un décor de Noël » → "noel" ; « décore mon site selon les fêtes » → "auto" ; « enlève le décor » → "off".
Pour reviews, faq et specialHours, renvoie la liste COMPLÈTE (existant + ajouts − retraits). N'invente jamais d'avis, de nom, de note, de prix ni de date.`,
    [...shot, { type: "text", text: `<sections_actuelles>\n${JSON.stringify(existing)}\n</sections_actuelles>\n\n<demande>\n${instruction}\n</demande>` }],
    "low",
    "eco",
  );
}

/** Jury-500 n°387 : l'IA a changé le téléphone, un horaire ou un prix alors que la demande n'en parlait pas ? On prévient. */
function surpriseChanges(before: SiteContent, after: SiteContent, instruction: string): string {
  const ask = instruction.toLowerCase();
  const found: string[] = [];
  const digits = (x: string | undefined) => (x ?? "").replace(/\D/g, "");
  if (digits(before.contact.phone) !== digits(after.contact.phone) && !/t[ée]l[ée]phone|t[ée]l\b|num[ée]ro|portable|appel/.test(ask)) found.push("le téléphone");
  if (JSON.stringify(before.hours) !== JSON.stringify(after.hours) && !/horaire|heure|ouv|ferm|\d\s*h|midi|soir|matin|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/.test(ask)) found.push("les horaires");
  const prices = (c: SiteContent) => new Map(c.offer.categories.flatMap((k) => k.items.map((i) => [i.name.trim().toLowerCase(), (i.price ?? "").replace(/\s/g, "")] as const)));
  const was = prices(before);
  const moved = [...prices(after)].filter(([name, price]) => was.has(name) && was.get(name) !== price).map(([name]) => name);
  if (moved.length && !/prix|€|euro|tarif|co[uû]te|augment|baiss|promo|r[ée]duc/.test(ask)) found.push(moved.length === 1 ? `le prix de « ${moved[0]} »` : `${moved.length} prix`);
  if (!found.length) return "";
  const list = found.length > 1 ? `${found.slice(0, -1).join(", ")} et ${found[found.length - 1]}` : found[0];
  return `J'ai aussi changé ${list}, sans que vous l'ayez demandé : c'est voulu ? Sinon, touchez la flèche « Annuler » en haut.`;
}

export async function editSiteContent(current: SiteContent, instruction: string, capture?: string) {
  const text = `<site_actuel>\n${JSON.stringify(forAi(current))}\n</site_actuel>\n\n<demande>\n${instruction}\n</demande>`;
  // Si la demande parle de photos, on montre les photos à l'IA pour qu'elle sache laquelle est laquelle.
  const showPhotos = /photo|image|visuel|en haut|en grand|galerie/i.test(instruction);
  const blocks: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  if (showPhotos) {
    current.photos.forEach((url, i) => {
      if (!isOwnPhoto(url)) return;
      blocks.push({ type: "text", text: `Photo n°${i + 1} (photos[${i}]) : ${url}` });
      blocks.push({ type: "image", source: { type: "url", url } });
    });
  }
  // Capture d'écran jointe par le commerçant : l'IA la regarde pour comprendre la demande (elle ne va pas sur le site).
  const shot: Anthropic.Beta.Messages.BetaContentBlockParam[] = capture && isOwnPhoto(capture)
    ? [
        { type: "text", text: "Capture d'écran envoyée par le commerçant pour montrer ce qu'il veut changer (ce n'est pas une photo à mettre sur le site) :" },
        { type: "image", source: { type: "url", url: capture } },
      ]
    : [];
  blocks.unshift(...shot);
  const wantsSettings = SETTINGS_ASK.test(instruction) || shot.length > 0;
  const [result, settings] = await Promise.all([
    ask(
      EditSchema,
      `Tu es l'assistant de SiteClic. Un commerçant te demande de modifier son site. Tu reçois le contenu actuel du site en JSON, éventuellement ses photos, et sa demande.\n\nRègles :
- Applique uniquement la demande. Dans changes, renvoie SEULEMENT les parties du site qui changent (chaque partie modifiée en entier, par exemple tout « hours » si un horaire change) et mets null partout ailleurs. Ne renvoie jamais une partie inchangée : cela coûte cher pour rien.
- Dans une partie modifiée, recopie à l'identique, mot pour mot, tout ce qui ne change pas.
- Si la demande donne une nouvelle information (horaires, prix, plat, téléphone…), mets-la à jour partout où elle apparaît.
- Photos : la première du tableau photos s'affiche en grand en haut du site, les suivantes dans la galerie. Tu peux changer leur ordre ou en retirer selon la demande, en recopiant les adresses exactement. Tu ne peux pas en inventer : pour en ajouter une, le commerçant utilise le bouton photo (appareil photo) à côté du message.
- Les avis clients, les questions fréquentes, les réseaux sociaux, la réservation, le plat du jour et le bandeau d'annonce sont des sections du site gérées par un autre assistant, en même temps que toi. Ne les recopie pas dans les textes et ne dis JAMAIS que le site n'a pas de section pour cela : si la demande ne parle que de ça, ne change rien et écris simplement « C'est noté. » dans reply.
- Ne refuse jamais une demande raisonnable : fais toujours le maximum de ce qui est demandé, à l'endroit le plus proche du contenu (points forts, histoire, offre, fin de page).
- Ce que tu ne peux pas faire toi-même, dis-le dans reply avec l'endroit exact : ajouter une photo (bouton appareil photo à côté du message), mettre le site en ligne (bouton « Mettre en ligne » en haut), commande à emporter, boutique, cartes cadeaux, rendez-vous, plan de salle, options et paiements (dans « Modifier moi-même »).
- Bouton principal (hero.cta, en haut, dans le menu et en bas de page) : pour changer son texte, modifie hero.cta. Pour l'enlever (« enlève le bouton », « retire Nous appeler »…), mets hero.cta à "". Pour retirer le numéro de téléphone, mets contact.phone à "" : tous les boutons « Appeler » disparaissent alors d'eux-mêmes, et si hero.cta parle d'appeler, mets-le aussi à "". Ne réponds jamais que tu ne peux pas enlever un bouton.
- Si la demande est floue (« change les couleurs », « fais mieux », sans dire quoi ni comment), ne devine pas : ne change rien et pose UNE question précise dans reply, avec 2 ou 3 choix concrets.
- Pour changer l'ambiance ou les couleurs, choisis le thème le plus proche parmi : bistrot, atelier, terracotta, minuit, jardin, riviera (méditerranée), galerie (minimaliste), retro.\n\n${WRITING_RULES}`,
      blocks.length ? [...blocks, { type: "text", text }] : text,
      "low",
      "eco",
    ),
    // Les réglages ne doivent jamais faire échouer la modification du contenu.
    wantsSettings ? editSettings(current, instruction, shot).catch((e) => { console.error("Réglages IA échoués", e); return null; }) : null,
  ]);
  const patch = settings ? settingsPatch(current, settings) : {};
  const settingsReply = Object.keys(patch).length ? settings?.reply.trim() || "C'est fait." : "";
  // Contenu réellement changé ? (sinon on ne garde que la réponse des réglages)
  const { photos: _p, ...before } = SiteContentSchema.parse(current);
  const edited = applyChanges(current, result.changes);
  const { photos: _p2, ...after } = edited;
  void _p; void _p2;
  const contentChanged = JSON.stringify(before) !== JSON.stringify(after);
  const reply = settingsReply
    ? (contentChanged && !/^c'est noté/i.test(result.reply.trim()) ? `${result.reply.trim()} ${settingsReply}` : settingsReply)
    : result.reply;
  const allowed = new Set(current.photos);
  const warn = surpriseChanges(current, edited, instruction);
  return {
    reply: warn ? `${reply} ⚠️ ${warn}` : reply,
    content: { ...edited, photos: edited.photos.filter((u) => allowed.has(u)) },
    settings: patch,
  };
}

/** Message clair (et sans secret) pour comprendre une panne, affiché au client avec un petit code. */
export function explainError(err: unknown, fallback: string): string {
  const message = explainErrorText(err, fallback);
  // Chaque panne est notée dans le journal (texte SQL 29) ; alerte e-mail si elle se répète.
  try {
    after(() => logIncident({ source: err instanceof Anthropic.APIError || err instanceof GenerationError ? "ia" : "serveur", message, detail: String((err as Error | null)?.stack ?? err).slice(0, 2000) }));
  } catch {
    /* hors d'une requête (tests) : rien à noter */
  }
  return message;
}

function explainErrorText(err: unknown, fallback: string): string {
  if (err instanceof GenerationError) return err.message;
  if (err instanceof Anthropic.APIError) {
    const detail = String((err.error as { error?: { message?: string } } | undefined)?.error?.message ?? err.message ?? "");
    if (err.status === 401) return "La clé de l'IA est refusée. Il faut la vérifier dans Vercel. (code IA-401)";
    if (/credit balance|billing/i.test(detail)) return "Le crédit de l'IA est épuisé. Il faut en racheter. (code IA-crédit)";
    if (err.status === 429) return "L'IA est très demandée en ce moment. Réessayez dans une minute. (code IA-429)";
    if (err.status && err.status >= 500) return "L'IA est momentanément indisponible. Réessayez dans un instant. (code IA-" + err.status + ")";
    return `${fallback} (code IA-${err.status ?? "?"} : ${detail.slice(0, 180)})`;
  }
  const e = err as { code?: string; message?: string; name?: string } | null;
  if (e && typeof e.code === "string" && typeof e.message === "string") {
    return `${fallback} (code BDD-${e.code} : ${e.message.slice(0, 140)})`;
  }
  return `${fallback} (code ${e?.name ?? "?"} : ${String(e?.message ?? err).slice(0, 140)})`;
}
