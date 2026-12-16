/* Mots calés sur le mouvement (16/12) : sans aucune IA, on regarde où ÇA BOUGE dans la vidéo.
   Chaque élément qui tombe sur le produit fait une « bouffée » de mouvement ; entre deux, l'image est calme.
   On en déduit le moment où chaque élément commence à tomber : le mot correspondant s'affiche à ce moment-là.
   Sert d'indice à l'IA qui regarde la vidéo, et de repli si elle ne répond pas. */

/** Écart moyen entre deux petites images grises (0-255), en ne regardant que le haut (les éléments tombent d'en haut ;
 *  le bas contient souvent des flammes ou de la fumée qui bougent tout le temps). */
export function frameDiff(a: Uint8ClampedArray | number[], b: Uint8ClampedArray | number[], w: number, h: number, part = 0.75) {
  const rows = Math.max(1, Math.round(h * part));
  let s = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < w; x++) s += Math.abs(a[y * w + x] - b[y * w + x]);
  return s / (rows * w);
}

/** Moments (secondes) où un nouvel élément commence à tomber, avec la « netteté » du creux qui le sépare du précédent
 *  (plus c'est bas, plus la séparation est claire). `diffs[i]` = mouvement entre l'image i et i+1. */
export function motionOnsets(times: number[], diffs: number[]) {
  const out: { t: number; depth: number }[] = [];
  if (diffs.length < 4) return out;
  const peak = Math.max(...diffs);
  if (peak <= 1) return out;
  const at = (i: number) => times[i] + (times[i + 1] - times[i]) * 0.25;
  const first = diffs.findIndex((x) => x > peak * 0.2);
  let last = diffs.length - 1;
  while (last > first && diffs[last] <= peak * 0.2) last--;
  out.push({ t: at(first), depth: 0 });
  const span = Math.max(2, Math.round(diffs.length / 12));
  for (let v = first + 1; v < last; v++) {
    if (diffs[v] > diffs[v - 1] || diffs[v] > diffs[v + 1]) continue;
    const left = Math.max(...diffs.slice(Math.max(first, v - span), v));
    const right = Math.max(...diffs.slice(v + 1, Math.min(last + 1, v + 1 + span)));
    const depth = diffs[v] / Math.max(1e-6, Math.min(left, right));
    // Un vrai creux : le mouvement retombe nettement entre deux éléments.
    if (depth < 0.8) out.push({ t: at(v), depth });
  }
  return out;
}

/** Un moment (0 à 1 du film) par élément : le 1er est là dès le début, les suivants commencent avec une bouffée de mouvement.
 *  null si la vidéo ne montre pas de mouvement clair. */
export function motionMarks(times: number[], diffs: number[], dur: number, n: number): number[] | null {
  if (n < 2 || !dur) return null;
  const on = motionOnsets(times, diffs);
  if (!on.length) return null;
  const end = times[times.length - 1];
  // Trop de creux : on garde les plus nets (le 1er départ reste toujours).
  while (on.length > n - 1) {
    let worst = 1;
    for (let k = 2; k < on.length; k++) if (on[k].depth > on[worst].depth) worst = k;
    on.splice(worst, 1);
  }
  // Pas assez : plusieurs éléments tombent sans pause, on coupe en deux le plus long moment de mouvement.
  while (on.length < n - 1) {
    let best = 0, len = -1;
    on.forEach((x, k) => { const l = (on[k + 1]?.t ?? Math.min(end, x.t + 1.6)) - x.t; if (l > len) { len = l; best = k; } });
    on.splice(best + 1, 0, { t: on[best].t + len / 2, depth: 1 });
  }
  return [0, ...on.map((x) => Math.min(0.97, Math.max(0, x.t / dur)))].map((v) => Math.round(v * 1000) / 1000);
}
