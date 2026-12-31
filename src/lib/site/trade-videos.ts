/* Vidéos de métier : UNE vidéo par métier, faite par l'IA vidéo de SiteClic (fal.ai), pour tous les sites de ce métier.
   Trois temps : 1) l'image du produit fini, 2) le propriétaire dit si elle lui plaît, 3) la même image avec le produit ouvert,
   puis la vidéo qui va de l'une à l'autre. L'image est en grand format large, le produit entier à droite, le vide à gauche pour le texte. */

export const IMAGE_MODEL = "fal-ai/nano-banana-pro";
export const EDIT_MODEL = "fal-ai/nano-banana-pro/edit";
export const VIDEO_MODEL = "fal-ai/veo3.1/fast/first-last-frame-to-video";

/** Prix fal.ai en centimes de dollar (vérifiés le 31/12/2026) : image 2K 0,15 $, vidéo 1080p sans son 0,10 $ la seconde. */
export const IMAGE_CENTS = 15;
export const VIDEO_CENTS = 80;
/** Ce que coûte la suite une fois l'image choisie : l'image de départ + la vidéo de 8 secondes. */
export const FILM_CENTS = IMAGE_CENTS + VIDEO_CENTS;
/** Plafond de dépense, essais ratés compris (« peut-être 2-3 € », 31/12/2026). */
export const CAP_CENTS = 250;

export type TradeStep = "image" | "choix" | "depart" | "lancement" | "video" | "pret" | "erreur";
export type TradeVideo = { id: string; trade: string; step: TradeStep; job: string; cost_cents: number; first_url: string; last_url: string; src: string; updated_at: string; created_at: string };

type Recipe = { label: string; closed: string; open: string; film: string };

const NO = "No hands, no people, no text, no letters, no logo, no props, no plate, no fries.";

export const RECIPES: Record<string, Recipe> = {
  burger: {
    label: "Burger",
    closed: `Ultra realistic high-end food photograph, wide 16:9 frame, shot on a full-frame camera with an 85mm lens, eye level, razor sharp focus on the whole burger, natural true-to-life colors. One single gourmet smash burger stands on a dark charcoal stone surface. The burger is placed in the RIGHT part of the frame: its center is at 70% of the frame width. It is about 45% of the frame height, with generous empty space above it and below it, and nothing cut off. Layers from bottom to top: toasted bottom bun, two crispy-edged seared beef patties each with a slice of melted cheddar, thin red onion rings, two tomato slices, fresh green lettuce, a little sauce, glossy golden sesame bun. Appetizing real food, visible meat texture, moist tomato, crisp lettuce, not plastic, not oversaturated. The whole LEFT half of the frame is empty: smooth very dark warm brown background, softly lit. Warm key light from the right, thin rim light on the bun, faint steam. ${NO}`,
    open: `Same photo, same camera, same framing, same light, same background, same surface. Lift the layers of this burger so they float apart vertically, exactly above each other, with clear even gaps between them, keeping the same order, the same size and the same horizontal position: the bottom bun stays on the surface exactly where it is, then the two patties with cheddar, then the red onion, then the tomato slices, then the lettuce, and the sesame bun on top. Every layer stays fully visible inside the frame, with empty space left above the top bun. The left half of the frame stays empty and dark. Razor sharp, ultra realistic. ${NO}`,
    film: `One single continuous shot, locked-off camera, no zoom, no cut. Premium food commercial in smooth slow motion. The floating layers of the burger hover for a moment, gently drifting, a few tiny drops and sesame seeds in the air, then they come down one after the other, from bottom to top, and settle softly onto each other: patties with melted cheddar, red onion, tomato, lettuce, and finally the sesame bun, which presses down very slightly so the cheese and sauce bulge a little. The finished burger then rests perfectly still, with faint steam rising. Every ingredient keeps its shape, texture and size at all times, nothing morphs, nothing is added, nothing disappears. The burger stays at the same place on the right of the frame; the left half stays empty and dark. Warm side light, natural colors, razor sharp. ${NO}`,
  },
};
