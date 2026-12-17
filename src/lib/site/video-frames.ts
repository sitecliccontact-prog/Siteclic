"use client";

/* Petites images d'une vidéo, prises dans le navigateur (aucun serveur vidéo) : pour que l'IA regarde la vidéo finie
   et dise à quel moment chaque élément apparaît vraiment (mots calés sur l'image). */

import { frameDiff, motionMarks } from "./motion-marks";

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

const measured = new Map<string, Promise<number[] | null>>();

/** Sur le site lui-même (chez le visiteur) : si la vidéo n'a pas encore ses moments calés, on regarde où ça bouge
 *  (une quarantaine de toutes petites images, sans IA, ≈ 2 à 5 s en arrière-plan) et on cale les mots dessus.
 *  Le résultat est gardé pour la visite (pas recalculé à chaque page). null si impossible. */
export function measureMarks(src: string, n: number): Promise<number[] | null> {
  const key = `${n}|${src}`;
  const hit = measured.get(key);
  if (hit) return hit;
  const job = (async () => {
    try {
      const saved = sessionStorage.getItem(`vfm:${key}`);
      if (saved) return JSON.parse(saved) as number[];
    } catch { /* stockage indisponible */ }
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = src;
    try {
      if (v.readyState < 1) await once(v, "loadedmetadata", 15_000);
      const dur = v.duration;
      if (!dur || !Number.isFinite(dur)) return null;
      const sw = 27, sh = 48;
      const cv = document.createElement("canvas");
      cv.width = sw;
      cv.height = sh;
      const g = cv.getContext("2d", { willReadFrequently: true });
      if (!g) return null;
      const steps = 30;
      let times: number[] = [], diffs: number[] = [];
      let prev: number[] | null = null;
      const sample = (t: number) => {
        g.drawImage(v, 0, 0, sw, sh);
        const px = g.getImageData(0, 0, sw, sh).data;
        const gray: number[] = [];
        for (let i = 0; i < px.length; i += 4) gray.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
        if (prev) diffs.push(frameDiff(prev, gray, sw, sh));
        prev = gray;
        times.push(t);
      };
      // Rapide : on JOUE la vidéo cachée en accéléré et on prend une image au passage (pas de saut d'image en image,
      // très lent sur téléphone car chaque saut redécode depuis l'image clé).
      type RVFC = HTMLVideoElement & { requestVideoFrameCallback?: (cb: (now: number, meta: { mediaTime: number }) => void) => number };
      const rv = v as RVFC;
      if (rv.requestVideoFrameCallback) {
        v.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none";
        document.body.appendChild(v);
        const gap = (dur - 0.08) / (steps - 1);
        let next = 0;
        await new Promise<void>((done) => {
          const stop = window.setTimeout(done, Math.max(6000, dur * 1000));
          const onFrame = (_: number, meta: { mediaTime: number }) => {
            const t = meta.mediaTime;
            if (t >= next - 0.02) { sample(t); next = t + gap; }
            if (v.ended || t >= dur - 0.1) { window.clearTimeout(stop); done(); return; }
            rv.requestVideoFrameCallback!(onFrame);
          };
          v.addEventListener("ended", () => { window.clearTimeout(stop); done(); }, { once: true });
          rv.requestVideoFrameCallback!(onFrame);
          v.playbackRate = 2.5;
          v.play().catch(() => { window.clearTimeout(stop); done(); });
        });
        v.pause();
      }
      // Sinon (ou si trop peu d'images) : saut d'image en image.
      if (times.length < steps * 0.5) {
        times = [];
        diffs = [];
        prev = null;
        for (let k = 0; k < steps; k++) {
          const t = Math.round(((k * (dur - 0.08)) / (steps - 1)) * 100) / 100;
          v.currentTime = t;
          await once(v, "seeked", 5000);
          sample(t);
        }
      }
      const marks = motionMarks(times, diffs, dur, n);
      if (marks) try { sessionStorage.setItem(`vfm:${key}`, JSON.stringify(marks)); } catch { /* plein */ }
      return marks;
    } catch {
      return null;
    } finally {
      v.remove();
      v.removeAttribute("src");
      v.load();
    }
  })();
  measured.set(key, job);
  return job;
}
