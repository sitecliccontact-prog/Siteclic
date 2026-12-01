/**
 * Les photos envoyées depuis 12/2026 existent en deux tailles :
 *   …/abc.w3200.webp  (haute définition, pour les grands écrans)
 *   …/abc.w1600.webp  (version légère, pour les téléphones)
 * La largeur est écrite dans le nom. Ce petit outil donne au navigateur le choix
 * de la bonne taille (srcset). Les anciennes photos restent affichées telles quelles.
 */
export const LIGHT_WIDTH = 1600;

const MARK = /\.w(\d+)\.(webp|jpg)$/;

export function lightVariant(url: string): string | null {
  const m = url.match(MARK);
  if (!m || Number(m[1]) <= LIGHT_WIDTH) return null;
  return url.replace(MARK, `.w${LIGHT_WIDTH}.$2`);
}

/** Attributs à ajouter à une <img> : srcSet + sizes, ou rien si la photo n'a qu'une taille. */
export function responsive(url: string | undefined, sizes = "(max-width: 700px) 100vw, 50vw"): { srcSet?: string; sizes?: string } {
  if (!url) return {};
  const m = url.match(MARK);
  const light = lightVariant(url);
  if (!m || !light) return {};
  return { srcSet: `${light} ${LIGHT_WIDTH}w, ${url} ${m[1]}w`, sizes };
}
