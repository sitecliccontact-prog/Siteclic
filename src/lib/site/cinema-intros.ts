/* Intros vidéo du Mode cinéma, une par métier (burger qui s'assemble, pain qui se découpe…).
   Les vidéos sont faites une seule fois (IA vidéo) et servent à tous les commerçants du même métier :
   aucun coût par client. Le défilement fait avancer la vidéo image par image.
   Une intro n'est proposée que si son fichier existe (ready: true) dans public/intros/. */

export type CinemaIntro = { id: string; label: string; src: string; poster: string; ready: boolean; match: RegExp };

const intro = (id: string, label: string, ready: boolean, match: RegExp): CinemaIntro =>
  ({ id, label, src: `/intros/${id}.mp4`, poster: `/intros/${id}.jpg`, ready, match });

/** L'ordre compte : le premier métier reconnu l'emporte (« pizzeria » avant « restaurant »). */
export const CINEMA_INTROS: CinemaIntro[] = [
  intro("burger", "🍔 Burger qui s'assemble", false, /burger|smash|snack|fast.?food/i),
  intro("pizza", "🍕 Pizza qui se garnit", false, /pizz/i),
  intro("boulangerie", "🥖 Pain qui se découpe", false, /boulang|pain|baguette|fournil|levain/i),
  intro("patisserie", "🍰 Gâteau qui se monte", false, /p[âa]tiss|g[âa]teau|chocolat|confiser/i),
  intro("cafe", "☕ Café latte", false, /caf[ée]|coffee|torr[ée]f|salon de th[ée]|brunch/i),
  intro("vin", "🍷 Vin versé", false, /\bvins?\b|cave|bar [àa] vin|caviste|domaine|cuv[ée]e/i),
  intro("fleuriste", "💐 Bouquet qui se compose", false, /fleur|florist|bouquet/i),
  intro("restaurant", "🍽️ Assiette dressée", false, /restaurant|bistrot|brasserie|cuisine|traiteur|table/i),
];

export const CINEMA_INTRO_IDS = ["auto", "aucune", "ia", "burger", "pizza", "boulangerie", "patisserie", "cafe", "vin", "fleuriste", "restaurant"] as const;
export type CinemaIntroId = (typeof CINEMA_INTRO_IDS)[number];

/** Une vidéo faite par l'IA n'est lue que si elle vient de notre stockage (jamais d'adresse quelconque). */
export const isOwnVideo = (src: string | undefined) => !!src && (
  /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/photos\/[\w-]+\/[\w.-]+\.mp4$/.test(src)
  // Vidéo envoyée par le commerçant lui-même (faite avec son téléphone, Higgsfield, CapCut…).
  || /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/videos\/[\w-]+\/intro\/[\w.-]+\.(mp4|webm|mov)$/.test(src));

/** L'intro à montrer : celle choisie par le commerçant, sinon devinée d'après son métier (« auto »). */
export function pickIntro(choice: string | undefined, text: string, ai?: { status: string; src: string; labels?: string[]; marks?: number[]; first?: string; upgrade?: boolean }): { src: string; poster: string; labels?: string[]; marks?: number[] } | null {
  if (choice === "aucune") return null;
  // La vidéo faite par l'IA pour ce commerce passe avant les vidéos de métier.
  if ((choice === "ia" || choice === "auto" || !choice) && (ai?.status === "ready" || (ai?.status === "pending" && ai.upgrade)) && isOwnVideo(ai.src)) {
    const labels = ai.labels?.filter((l) => l.trim());
    // Les moments relevés ne valent que pour la liste de mots d'origine (si le commerçant a changé les mots, on revient au partage régulier).
    const marks = labels && ai.marks && ai.marks.length === labels.length && labels.length === ai.labels?.length ? ai.marks : undefined;
    // Image de départ (rangée chez nous) = 1re image de la vidéo : affichée tout de suite, pas d'écran noir pendant le chargement.
    const poster = ai.first && /^https:\/\/[^/]+\.supabase\.co\//.test(ai.first) && !ai.upgrade ? ai.first : "";
    return { src: ai.src, poster, labels, ...(marks ? { marks } : {}) };
  }
  if (choice === "ia") return null;
  const ready = CINEMA_INTROS.filter((i) => i.ready);
  const hit = choice && choice !== "auto" ? ready.find((i) => i.id === choice) : ready.find((i) => i.match.test(text));
  // Seulement l'adresse et l'image : l'objet complet (avec son RegExp) ne passe pas vers le navigateur.
  return hit ? { src: hit.src, poster: hit.poster } : null;
}

/** Vidéo Essai réussie faite par l'IA, qu'on peut refaire en qualité max (les essais tournent sur le modèle « lite »). */
export function canUpgradeVideo(ai: { status: string; job?: string; quality?: string; veo?: string; prompt?: string }) {
  const quality = ai.quality ?? (ai.job?.includes("/lite") ? "essai" : "max");
  return ai.status === "ready" && !!ai.job && quality === "essai" && !!(ai.veo || ai.prompt);
}
