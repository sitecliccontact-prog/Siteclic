"use client";

/* Petites images d'une vidéo, prises dans le navigateur (aucun serveur vidéo) : pour que l'IA regarde la vidéo finie
   et dise à quel moment chaque élément apparaît vraiment (mots calés sur l'image). */

import { frameDiff } from "./motion-marks";

const once = (el: HTMLVideoElement, ev: string, ms: number) => new Promise<void>((ok, ko) => {
  const t = window.setTimeout(() => { el.removeEventListener(ev, on); ko(new Error(`${ev} trop long`)); }, ms);
  const on = () => { window.clearTimeout(t); el.removeEventListener(ev, on); ok(); };
  el.addEventListener(ev, on);
});

/** Prend `count` images régulières de la vidéo (petites, en JPEG). Échoue si le navigateur n'a pas le droit de lire l'image. */
export async function grabFrames(src: string, count = 24, width = 216): Promise<{ dur: number; frames: { t: number; data: string }[]; motion: { times: number[]; diffs: number[] } }> {
  const v = document.createElement("video");
  v.crossOrigin = "anonymous";
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  v.src = src;
  try {
    if (v.readyState < 1) await once(v, "loadedmetadata", 20_000);
    const dur = v.duration;
    if (!dur || !Number.isFinite(dur)) throw new Error("durée inconnue");
    const w = width, h = Math.round((width * (v.videoHeight || 16)) / (v.videoWidth || 9));
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    if (!g) throw new Error("dessin impossible");
    // Toute petite image grise en plus, deux fois plus souvent : pour repérer où ça bouge (motion-marks.ts).
    const sw = 27, sh = 48;
    const small = document.createElement("canvas");
    small.width = sw;
    small.height = sh;
    const sg = small.getContext("2d", { willReadFrequently: true });
    const frames: { t: number; data: string }[] = [];
    const times: number[] = [], diffs: number[] = [];
    let prev: number[] | null = null;
    const steps = count * 2 - 1;
    for (let k = 0; k < steps; k++) {
      // Du début à juste avant la fin, à intervalles réguliers.
      const t = Math.round(((k * (dur - 0.08)) / (steps - 1)) * 100) / 100;
      v.currentTime = t;
      await once(v, "seeked", 8000);
      if (k % 2 === 0) {
        g.drawImage(v, 0, 0, w, h);
        frames.push({ t, data: cv.toDataURL("image/jpeg", 0.72) });
      }
      if (sg) {
        sg.drawImage(v, 0, 0, sw, sh);
        const px = sg.getImageData(0, 0, sw, sh).data;
        const gray: number[] = [];
        for (let i = 0; i < px.length; i += 4) gray.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
        if (prev) diffs.push(frameDiff(prev, gray, sw, sh));
        prev = gray;
        times.push(t);
      }
    }
    return { dur, frames, motion: { times, diffs } };
  } finally {
    v.removeAttribute("src");
    v.load();
  }
}
