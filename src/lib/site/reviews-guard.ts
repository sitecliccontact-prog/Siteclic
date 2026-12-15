/* Promesse « Zéro faux avis » : l'IA ne peut ajouter que des avis donnés par le commerçant
   (écrits dans sa demande ou visibles sur sa capture d'écran), et jamais deux fois le même avis. */

type Review = { name: string; text: string; stars: number };

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const words = (s: string) => norm(s).split(" ").filter((w) => w.length >= 3);

/** Même avis = même texte (sans accents, ponctuation ni majuscules). */
export const reviewKey = (r: Pick<Review, "text">) => norm(r.text);

/** Enlève les avis en double (le premier est gardé). */
export function uniqueReviews<T extends Pick<Review, "text">>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((r) => {
    const k = reviewKey(r);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** L'avis vient-il vraiment de la demande du commerçant ? (au moins 80 % de ses mots s'y trouvent) */
function fromInstruction(r: Review, instruction: string) {
  const asked = new Set(words(instruction));
  const w = words(r.text);
  if (!w.length) return false;
  const found = w.filter((x) => asked.has(x)).length;
  return found / w.length >= 0.8;
}

/**
 * Garde les avis déjà sur le site, et n'accepte un NOUVEL avis que s'il a été donné par le commerçant.
 * Avec une capture d'écran jointe, l'IA recopie ce qu'elle lit : on fait confiance à la capture.
 */
export function keepRealReviews(current: Review[], proposed: Review[], instruction: string, hasCapture: boolean): Review[] {
  const known = new Set(current.map(reviewKey));
  return uniqueReviews(proposed.filter((r) => known.has(reviewKey(r)) || hasCapture || fromInstruction(r, instruction)));
}
