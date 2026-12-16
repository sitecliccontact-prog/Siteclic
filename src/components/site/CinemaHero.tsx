"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { responsive } from "@/lib/site/photo-sizes";
import { measureMarks } from "@/lib/site/video-frames";

/* « Mode cinéma » : le haut du site devient un petit film qui avance quand on fait défiler.
   Les photos du commerçant passent en plein écran l'une après l'autre (zoom lent, passage en rond
   ou rideau de lumière), ses phrases apparaissent par-dessus, puis une sélection de sa carte.
   Aucun appel à l'IA : tout est fait par le navigateur (transformations et découpes CSS).
   Sans programme (site téléchargé) ou si le visiteur a demandé « moins d'animations » :
   on garde simplement la première photo en grand avec le titre. */

export type CinemaLook = "elegance" | "energie" | "magazine";
export type CinemaTransition = "auto" | "rond" | "rideau" | "portes" | "zoom" | "fondu" | "carte" | "decoupage";
export type CinemaSpeed = "lente" | "normale" | "rapide";
const SPEED: Record<CinemaSpeed, number> = { lente: 1.6, normale: 1.05, rapide: 0.7 };
/** clip : vidéo de la scène (caisse qui s'ouvre, vin versé…) qui avance image par image au défilement. */
export type CinemaScene = { photo: string; kicker: string; title: string; text: string; clip?: string };
/** Découpage : la photo arrive en bandes verticales, du centre vers les bords. */
const STRIPS = 7;
export type CinemaPick = { name: string; text: string; price: string };

type Props = {
  look: CinemaLook;
  transition?: CinemaTransition;
  speed?: CinemaSpeed;
  /** Mot géant en fond : null = aucun, "" = automatique (tiré de chaque titre), sinon ce mot partout. */
  giant?: string | null;
  brand: string;
  scenes: CinemaScene[];
  picks: CinemaPick[];
  picksTitle: string;
  picksPhoto: string;
  cta?: { label: string; href: string } | null;
  labels: { scroll: string; skip?: string; more?: string };
  /** Intro vidéo du métier (burger qui s'assemble…) : le défilement la fait avancer image par image, avant les photos. */
  intro?: { src: string; poster: string; labels?: string[]; marks?: number[] } | null;
  /** Décor de fêtes éventuel, posé au-dessus de la première photo. */
  children?: React.ReactNode;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const two = (n: number) => String(n).padStart(2, "0");
const ROMAN = ["I", "II", "III", "IV", "V", "VI"];
/** Le mot géant en fond (idée « affiche ») : le mot le plus long du titre. */
const GENERIC = /^(maison|chez|les?|la|du|des|restaurant|boulangerie|p[âa]tisserie|bar|caf[ée]|salon|institut|atelier|bistrot|brasserie|boutique|cave|garage|studio|domaine|ch[âa]teau|h[ôo]tel|pizzeria|snack|the|and)$/i;
/** Le grand mot du style Magazine : le mot qui distingue le nom (« Maison Sauvan » → SAUVAN). */
const brandWord = (brand: string) => {
  const words = brand.split(/[\s,.;:!?«»"'’&-]+/).filter((w) => w.length >= 3);
  return (words.filter((w) => !GENERIC.test(w)).pop() ?? words.pop() ?? "").toUpperCase();
};
const giantWord = (title: string) => (title.split(/[\s,.;:!?«»"'’-]+/).filter((w) => w.length >= 4).sort((a, b) => b.length - a.length)[0] ?? "").toUpperCase();

/** Amène une vidéo au moment voulu en la JOUANT (lecture native : fluide, image nette), au lieu de sauter
    image par image à chaque cran de défilement (saccadé, image floue quand on s'arrête).
    En avant : elle joue, plus vite si elle est en retard, et ralentit en arrivant. En arrière : petits sauts. */
function chaser(v: HTMLVideoElement) {
  let goal = 0, raf = 0, seeking = false;
  const onSeeked = () => { seeking = false; };
  v.addEventListener("seeked", onSeeked);
  const tick = () => {
    raf = 0;
    const d = v.duration;
    if (!d || !Number.isFinite(d) || v.readyState < 2) { raf = requestAnimationFrame(tick); return; }
    const want = Math.min(d - 0.05, Math.max(0, goal));
    const diff = want - v.currentTime;
    if (diff > 0.03) {
      const rate = Math.min(4, Math.max(0.5, diff * 2.6));
      if (Math.abs(v.playbackRate - rate) > 0.04) v.playbackRate = rate;
      if (v.paused) v.play().catch(() => {});
      raf = requestAnimationFrame(tick);
    } else if (diff < -0.08) {
      // Les navigateurs ne jouent pas à l'envers : on recule par sauts, un à la fois (le suivant attend la fin du précédent).
      if (!v.paused) v.pause();
      if (!seeking) { seeking = true; v.currentTime = Math.max(want, v.currentTime - Math.max(0.12, -diff / 3)); }
      raf = requestAnimationFrame(tick);
    } else if (!v.paused) v.pause();
  };
  return {
    set(t: number) { goal = t; if (!raf) raf = requestAnimationFrame(tick); },
    stop() { cancelAnimationFrame(raf); raf = 0; v.removeEventListener("seeked", onSeeked); v.pause(); },
  };
}

/** Le conteneur qui défile (la fenêtre sur le vrai site, la colonne d'aperçu dans l'éditeur). */
export function scrollerOf(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p && p !== document.body) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight + 1) return p;
    p = p.parentElement;
  }
  return null;
}

/** Les mots d'un titre, chacun dans un cache, pour les faire monter l'un après l'autre. */
function Words({ text, italicLast = 0 }: { text: string; italicLast?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  // Style « Élégance » : les derniers mots du titre en italique, comme dans les maisons de luxe.
  const cut = words.length > 3 ? words.length - italicLast : words.length;
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}><span className={`s-cw ${i >= cut ? "is-it" : ""}`}><span style={{ "--w": i } as CSSProperties}>{w}</span></span>{" "}</Fragment>
      ))}
    </>
  );
}

/** Style « Magazine » : la grande phrase d'ouverture, avec de petites photos rondes posées entre les mots
   et les derniers mots surlignés au feutre. */
function MagLede({ text, chips }: { text: string; chips: string[] }) {
  const words = text.split(/\s+/).filter(Boolean);
  const n = words.length;
  const at = new Map<number, string>();
  if (n >= 4 && chips[0]) at.set(Math.max(0, Math.round(n * 0.25) - 1), chips[0]);
  if (n >= 7 && chips[1]) at.set(Math.round(n * 0.6) - 1, chips[1]);
  const hl = n > 3 ? n - 2 : n;
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className={`s-cw ${i >= hl ? "is-hl" : ""}`}><span style={{ "--w": i } as CSSProperties}>{w}</span></span>{" "}
          {at.has(i) && (
            <><span className="s-mag-chip" style={{ "--w": i } as CSSProperties} aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={at.get(i)} {...responsive(at.get(i)!, "64px")} alt="" referrerPolicy="no-referrer" decoding="async" draggable={false} />
            </span>{" "}</>
          )}
        </Fragment>
      ))}
    </>
  );
}

export function CinemaHero({ look, transition = "auto", speed = "normale", giant = "", intro = null, brand, scenes, picks, picksTitle, picksPhoto, cta, labels, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  const layers = [...scenes.map((s) => s.photo), ...(picks.length ? [picksPhoto] : [])];
  const layerClips = scenes.map((s) => s.clip ?? "");
  const clipKey = layerClips.join("|");
  const total = layers.length;
  const last = total - 1;
  const mode = transition === "auto" ? (look === "energie" ? "rideau" : look === "magazine" ? "carte" : "rond") : transition;
  const mag = look === "magazine";
  /** Longueur de l'intro vidéo, en « écrans » de défilement. */
  const introWords = intro?.labels?.filter((w) => w.trim()).slice(0, 8) ?? [];
  const marksKey = intro?.marks && intro.marks.length === introWords.length && introWords.length === intro.labels?.length ? intro.marks.join(",") : "";
  const I = intro ? Math.max(1.5, 0.55 * introWords.length + 0.6) : 0;
  // En Magazine, le grand mot vit dans la page d'ouverture (la photo glissée entre ses lettres).
  const giants = giant === null || mag ? [] : scenes.map((sc) => (giant ? giant.toUpperCase() : giantWord(sc.title)));
  const magWord = !mag || giant === null ? "" : (giant || brandWord(brand)).toUpperCase();

  useEffect(() => {
    const root = ref.current;
    if (!root || last < 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = root.querySelector<HTMLElement>(".s-cine-stage")!;
    const els = Array.from(root.querySelectorAll<HTMLElement>(".s-cine-layer"));
    const imgs = els.map((l) => l.querySelector<HTMLElement>(":scope > video") ?? l.querySelector<HTMLElement>("img"));
    const clips = els.map((l) => l.querySelector<HTMLVideoElement>(":scope > video"));
    const cuts = els.map((l) => Array.from(l.querySelectorAll<HTMLElement>(".s-cine-cut")));
    const clipRuns = clips.map((v) => (v ? chaser(v) : null));
    clips.forEach((v) => {
      if (!v) return;
      const prime = () => { v.play().then(() => v.pause()).catch(() => {}); };
      if (v.readyState >= 2) prime(); else v.addEventListener("loadeddata", prime, { once: true });
    });
    const rings = els.map((l) => l.querySelector<HTMLElement>(".s-cine-ring"));
    const streaks = els.map((l) => l.querySelector<HTMLElement>(".s-cine-streak"));
    const doors = els.map((l) => Array.from(l.querySelectorAll<HTMLElement>(".s-cine-door")));
    const texts = Array.from(root.querySelectorAll<HTMLElement>("[data-scene]"));
    const ticks = Array.from(root.querySelectorAll<HTMLElement>("[data-tick]"));
    const giants = Array.from(root.querySelectorAll<HTMLElement>("[data-giant]"));
    const count = root.querySelector<HTMLElement>(".s-cine-count b");
    const clock = root.querySelector<HTMLElement>(".s-cine-clock");
    const bar = root.querySelector<HTMLElement>(".s-cine-bar i");
    const card = root.querySelector<HTMLElement>(".s-mag-card");
    // Point de départ de « la photo qui grandit » : la carte d'ouverture en Magazine, sinon une carte au centre.
    let from = { t: 26, r: 22, b: 30, l: 22, rad: 18 };
    const video = root.querySelector<HTMLVideoElement>(".s-cine-video .s-cine-video-main");
    // Sur un écran large (ordinateur), la vidéo en hauteur est montrée entière au centre, sur un fond flou fait de la même vidéo.
    const backdrop = root.querySelector<HTMLVideoElement>(".s-cine-video .s-cine-video-bg");
    const introTitle = root.querySelector<HTMLElement>(".s-cine-introtitle");
    const words = Array.from(root.querySelectorAll<HTMLElement>("[data-word]"));
    const videoRun = video ? chaser(video) : null;
    const backdropRun = backdrop?.getAttribute("src") ? chaser(backdrop) : null;
    if (video) {
      // Certains téléphones n'autorisent l'avance image par image qu'après une première lecture (muette).
      const prime = () => { video.play().then(() => video.pause()).catch(() => {}); };
      if (video.readyState >= 2) prime(); else video.addEventListener("loadeddata", prime, { once: true });
    }
    let scroller: HTMLElement | null = null;
    // Ce qui défile (la page, ou la colonne d'aperçu de l'éditeur). Dans l'éditeur sur téléphone, l'aperçu est
    // caché au départ (onglet « Voir ») : on ne le trouve qu'à son affichage, et il faut alors y rebrancher l'écoute.
    let target: HTMLElement | Window | null = null;
    let active = -1;
    let frame = 0;

    root.classList.add("is-live");
    // Déclarée avant measure(), qui la branche sur ce qui défile ; paint (plus bas) n'est appelée qu'au défilement.
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const measure = () => {
      scroller = scrollerOf(root);
      const next: HTMLElement | Window = scroller ?? window;
      if (next !== target) {
        target?.removeEventListener("scroll", onScroll);
        next.addEventListener("scroll", onScroll, { passive: true });
        target = next;
      }
      // Dans l'éditeur, la « fenêtre » est la colonne d'aperçu : la scène prend sa hauteur.
      if (scroller) root.style.setProperty("--cine-vh", `${scroller.clientHeight}px`);
      else root.style.removeProperty("--cine-vh");
      const wide = stage.clientWidth > stage.clientHeight * 0.85;
      root.classList.toggle("is-wide", wide);
      if (wide && video && backdrop && !backdrop.getAttribute("src")) backdrop.src = video.currentSrc || video.src;
      if (card) {
        const s = stage.getBoundingClientRect(), c = card.getBoundingClientRect();
        if (s.width && s.height && c.width) {
          const pc = (v: number, d: number) => clamp((v / d) * 100, 0, 48);
          from = { t: pc(c.top - s.top, s.height), r: pc(s.right - c.right, s.width), b: pc(s.bottom - c.bottom, s.height), l: pc(c.left - s.left, s.width), rad: 14 };
        }
      }
    };

    // Mots de l'intro vidéo : chaque mot s'affiche quand SON élément tombe (moments calés sur la vidéo s'il y en a,
    // sinon à intervalles réguliers), un tout petit peu avant pour qu'on ait le temps de le lire.
    const marksAt = marksKey ? marksKey.split(",").map(Number) : [];
    // Vidéo pas encore calée : on la cale ici même, en regardant où ça bouge (sans IA).
    let alive = true;
    if (!marksKey && video && words.length >= 2 && intro?.src) {
      measureMarks(intro.src, words.length).then((m) => { if (alive && m?.length === words.length && !marksAt.length) { marksAt.push(...m); drawWords(); } });
    }
    let introU = 0;
    const drawWords = () => {
      const n = words.length;
      if (!n) return;
      const d = video?.duration;
      // Moment du film réellement affiché ; au-delà de l'intro (u = 1), on suit le défilement.
      const at = video && d && Number.isFinite(d) && video.readyState >= 2 && introU < 1 ? clamp(video.currentTime / d) : introU;
      const b = 0.9;
      const st = (k: number) => k === 0 ? 0 : Math.max(0, (marksAt.length === n ? marksAt[k] : 0.1 + (k * (b - 0.1)) / n) - 0.015);
      words.forEach((el, k) => {
        const s0 = st(k), s1 = k === n - 1 ? 2 : st(k + 1);
        // Le 1er mot arrive quand le titre d'ouverture s'est effacé (on a commencé à descendre).
        const inn = k === 0 ? clamp((introU - 0.1) / 0.05) : clamp((at - s0) / 0.03);
        const out = k === n - 1 ? clamp((introU - b) / 0.06) : clamp((at - (s1 - 0.02)) / 0.02);
        const o = Math.min(inn, 1 - out);
        el.style.opacity = String(o);
        el.style.transform = `translateY(${(1 - inn) * 24 - out * 18}px)`;
        el.style.filter = `blur(${(1 - o) * 6}px)`;
      });
    };
    let wordsRaf = 0;
    const wordsLoop = () => { drawWords(); wordsRaf = video && !video.paused ? requestAnimationFrame(wordsLoop) : 0; };
    const onPlay = () => { if (!wordsRaf) wordsRaf = requestAnimationFrame(wordsLoop); };
    if (video && words.length) {
      video.addEventListener("play", onPlay);
      video.addEventListener("seeked", drawWords);
    }

    const paint = () => {
      frame = 0;
      const vh = stage.offsetHeight;
      const r = root.getBoundingClientRect();
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      const run = Math.max(1, r.height - vh);
      const p = clamp((top - r.top) / run);
      const T = p * (last + I); // position dans tout le film (intro comprise)
      const t = Math.max(0, T - I); // position dans les photos
      const u = I ? clamp(T / I) : 1; // avancement de l'intro vidéo
      if (video) {
        const d = video.duration;
        if (d && Number.isFinite(d)) {
          const want = Math.min(d - 0.04, u * d);
          videoRun?.set(want);
          backdropRun?.set(want);
        }
        const wrap = video.parentElement!;
        wrap.style.opacity = u < 0.78 ? "1" : String(clamp(1 - (u - 0.78) / 0.22));
        wrap.style.visibility = u >= 1 ? "hidden" : "visible";
      }
      if (introTitle) {
        // L'animation d'arrivée du titre garde la main sur l'opacité : on la coupe dès qu'on descend, pour qu'il s'efface.
        if (u > 0.01) introTitle.style.animation = "none";
        introTitle.style.opacity = String(clamp(1 - u * (words.length ? 6 : 2.2)));
      }
      // Les mots de la vidéo (« Avocat », « Steak »…) : un à la fois, calés sur l'IMAGE qu'on voit (la vidéo rattrape le doigt
      // en se jouant, elle a parfois un peu de retard : les mots suivent la vidéo, pas le doigt).
      introU = u;
      drawWords();
      root.classList.toggle("is-intro", I > 0 && u < 0.9);
      const w = stage.clientWidth, h = stage.clientHeight;
      const ref = Math.hypot(w, h) / Math.SQRT2; // base des pourcentages de circle()

      els.forEach((el, i) => {
        const e = i === 0 ? 1 : clamp(t - (i - 1)); // arrivée de la photo
        const x = clamp(t - i); // départ (recouverte par la suivante)
        const life = clamp((t - (i - 1)) / 2); // toute sa vie à l'écran
        const img = imgs[i];
        el.style.visibility = e <= 0 || x >= 1 ? "hidden" : "visible";
        el.style.setProperty("--x", x.toFixed(3));
        if (e <= 0 || x >= 1 || !img) return;
        const ee = easeInOut(e);
        const shown = i === 0 || e >= 1;
        // Vidéo de la scène : elle avance pendant toute sa vie à l'écran, et recule si on remonte.
        const clip = clips[i];
        if (clip) {
          const d = clip.duration;
          if (d && Number.isFinite(d)) {
            const want = Math.min(d - 0.04, clamp((t - (i - 1) - 0.25) / 1.55) * d);
            clipRuns[i]?.set(want);
          }
        }
        // Mouvement de la photo : zoom lent pendant toute sa vie, petit recul quand la suivante arrive.
        const pan = (i % 2 ? -1 : 1) * 2.2 * (life - 0.5);
        if (mode === "rond") {
          const radius = ee * 76;
          el.style.clipPath = shown ? "none" : `circle(${radius.toFixed(2)}% at 50% 50%)`;
          el.style.opacity = "1";
          const sc = (1.34 - 0.26 * easeOut(e)) * (1.06 - 0.06 * life) * (1 + 0.14 * easeInOut(x));
          img.style.transform = `translate3d(${pan.toFixed(2)}%, ${(-3 * x).toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
          const ring = rings[i];
          if (ring) {
            const px = (radius / 100) * ref * 2;
            ring.style.width = ring.style.height = `${px.toFixed(1)}px`;
            ring.style.opacity = shown ? "0" : String(Math.min(1, e * 6) * Math.pow(1 - e, 0.6));
          }
        } else if (mode === "rideau") {
          const cut = (1 - ee) * 100;
          el.style.clipPath = shown ? "none" : `inset(${cut.toFixed(2)}% 0 0 0)`;
          el.style.opacity = "1";
          const sc = (1.22 - 0.16 * easeOut(e)) * (1.05 - 0.05 * life) * (1 + 0.08 * easeInOut(x));
          img.style.transform = `translate3d(0, ${(-7 * easeInOut(x) + 4 * (1 - ee)).toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
          const st = streaks[i];
          if (st) {
            st.style.top = `${cut.toFixed(2)}%`;
            st.style.opacity = shown ? "0" : String(Math.sin(Math.PI * e));
          }
        } else if (mode === "portes") {
          const half = (1 - ee) * 50;
          el.style.clipPath = shown ? "none" : `inset(0 ${half.toFixed(2)}% 0 ${half.toFixed(2)}%)`;
          el.style.opacity = "1";
          const sc = (1.18 - 0.12 * easeOut(e)) * (1.05 - 0.05 * life) * (1 + 0.1 * easeInOut(x));
          img.style.transform = `translate3d(${pan.toFixed(2)}%, 0, 0) scale(${sc.toFixed(4)})`;
          doors[i].forEach((d, k) => {
            d.style.left = `${(k ? 100 - half : half).toFixed(2)}%`;
            d.style.opacity = shown ? "0" : String(Math.sin(Math.PI * e));
          });
        } else if (mode === "carte") {
          // La photo part d'une petite carte posée sur la page et grandit jusqu'à remplir l'écran.
          const k = 1 - ee;
          el.style.clipPath = shown ? "none"
            : `inset(${(from.t * k).toFixed(2)}% ${(from.r * k).toFixed(2)}% ${(from.b * k).toFixed(2)}% ${(from.l * k).toFixed(2)}% round ${(from.rad * k).toFixed(1)}px)`;
          el.style.opacity = shown ? "1" : Math.min(1, e * 6).toFixed(3);
          const sc = (1.16 - 0.12 * easeOut(e)) * (1.05 - 0.05 * life) * (1 - 0.06 * easeInOut(x));
          img.style.transform = `translate3d(0, ${(-4 * easeInOut(x)).toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
        } else if (mode === "decoupage") {
          // Bandes verticales qui tombent l'une après l'autre, du centre vers les bords (avec un liseré de lumière).
          const pts: string[] = ["0% 0%"];
          const mid = (STRIPS - 1) / 2;
          for (let j = 0; j < STRIPS; j++) {
            const delay = (Math.abs(j - mid) / mid) * 0.45;
            const hj = shown ? 100 : easeInOut(clamp((e - delay) / 0.55)) * 100;
            const x0 = (j * 100) / STRIPS, x1 = ((j + 1) * 100) / STRIPS + (j < STRIPS - 1 ? 0.05 : 0);
            pts.push(`${x0.toFixed(2)}% 0%`, `${x0.toFixed(2)}% ${hj.toFixed(2)}%`, `${x1.toFixed(2)}% ${hj.toFixed(2)}%`, `${x1.toFixed(2)}% 0%`);
            const c = cuts[i][j];
            if (c) {
              c.style.top = `${hj.toFixed(2)}%`;
              c.style.opacity = shown || hj <= 0 || hj >= 100 ? "0" : "1";
            }
          }
          el.style.clipPath = shown ? "none" : `polygon(${pts.join(",")})`;
          el.style.opacity = "1";
          const sc = (1.2 - 0.14 * easeOut(e)) * (1.05 - 0.05 * life) * (1 + 0.08 * easeInOut(x));
          img.style.transform = `translate3d(0, ${(-5 * easeInOut(x) + 3 * (1 - ee)).toFixed(2)}%, 0) scale(${sc.toFixed(4)})`;
        } else if (mode === "zoom") {
          // On « plonge » dans la photo : elle grossit et s'efface, la suivante apparaît derrière.
          el.style.clipPath = "none";
          el.style.opacity = shown ? "1" : easeInOut(e).toFixed(3);
          const sc = (1.25 - 0.2 * easeOut(e)) * (1.05 - 0.05 * life) * (1 + 1.6 * Math.pow(x, 2.2));
          img.style.transform = `translate3d(0, 0, 0) scale(${sc.toFixed(4)})`;
        } else {
          el.style.clipPath = "none";
          el.style.opacity = shown ? "1" : easeInOut(e).toFixed(3);
          const sc = (1.12 - 0.08 * easeOut(e)) * (1.05 - 0.05 * life) * (1 + 0.06 * easeInOut(x));
          img.style.transform = `translate3d(${pan.toFixed(2)}%, 0, 0) scale(${sc.toFixed(4)})`;
        }
      });

      giants.forEach((g) => {
        const u = t - Number(g.dataset.giant);
        g.style.opacity = String(clamp(1 - Math.abs(u) * 1.8));
        g.style.transform = `translate3d(${(-u * 22).toFixed(2)}%, 0, 0)`;
      });

      const inIntro = I > 0 && u < 0.9;
      if (inIntro && active !== -1) {
        // Pendant la vidéo, les textes se retirent ; ils remonteront mot par mot à la sortie.
        active = -1;
        texts.forEach((el) => el.classList.remove("on"));
      }
      const now = inIntro ? -1 : Math.min(last, Math.round(t - 0.12 < 0 ? 0 : t + 0.12 > last ? last : t));
      if (!inIntro && now !== active) {
        active = now;
        texts.forEach((el) => el.classList.toggle("on", Number(el.dataset.scene) === now));
        ticks.forEach((el) => el.classList.toggle("on", Number(el.dataset.tick) === now));
        if (count) count.textContent = two(now + 1);
      }
      root.classList.toggle("is-moving", T > 0.08);
      root.classList.toggle("is-end", t > last - 0.02);
      if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
      if (clock) {
        const sec = Math.round(p * 42);
        clock.textContent = `00:${two(sec)}:${two(Math.round((p * 42 * 24) % 24))}`;
      }
    };
    const onResize = () => { measure(); onScroll(); };

    measure();
    // Ouverture : le titre se retire puis monte mot par mot, comme au début d'un film.
    texts.forEach((el) => el.classList.remove("on"));
    root.querySelector(".s-cine-stage")?.getBoundingClientRect();
    frame = requestAnimationFrame(() => requestAnimationFrame(paint));
    window.addEventListener("resize", onResize);
    // L'aperçu de l'éditeur peut changer de taille (onglets, rotation) : on remesure.
    const ro = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    return () => {
      target?.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(wordsRaf);
      alive = false;
      video?.removeEventListener("play", onPlay);
      video?.removeEventListener("seeked", drawWords);
      videoRun?.stop();
      backdropRun?.stop();
      clipRuns.forEach((r) => r?.stop());
      root.classList.remove("is-live");
    };
  }, [mode, last, mag, I, clipKey, marksKey, intro?.src]);

  /** Bouton « Passer l'intro » / « Voir la suite » : saute le film et descend au reste du site. */
  const skip = () => {
    const root = ref.current;
    if (!root) return;
    const sc = scrollerOf(root);
    const r = root.getBoundingClientRect();
    const top = sc ? sc.getBoundingClientRect().top : 0;
    const by = r.bottom - top - (sc ? 0 : 0) - 1;
    (sc ?? window).scrollBy({ top: by, behavior: "smooth" });
  };
  const opening = scenes[0];
  return (
    <section ref={ref} id="top" className={`s-cine s-cine-${look} s-cine-${mode}`} style={{ "--steps": last + I, "--cine-k": SPEED[speed] ?? 1.05 } as CSSProperties} aria-label={brand}>
      <div className="s-cine-stage">
        {layers.map((src, i) => {
          const isPicks = picks.length > 0 && i === last;
          return (
            <div key={i} className={`s-cine-layer ${isPicks ? "is-picks" : ""} ${mag && i === 0 ? "is-paper" : ""}`} style={{ zIndex: i + 1 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} {...responsive(src, "100vw")} alt="" referrerPolicy="no-referrer" decoding="async"
                fetchPriority={i === 0 ? "high" : "low"} draggable={false} />
              {layerClips[i] && (
                <video src={layerClips[i]} poster={src} muted playsInline preload="auto" disablePictureInPicture aria-hidden />
              )}
              <span className="s-cine-shade" aria-hidden />
              {i > 0 && mode === "decoupage" && Array.from({ length: STRIPS }, (_, j) => (
                <span key={j} className="s-cine-cut" style={{ left: `${(j * 100) / STRIPS}%`, width: `${100 / STRIPS}%` }} aria-hidden />
              ))}
              {i > 0 && mode === "rond" && <span className="s-cine-ring" aria-hidden />}
              {i > 0 && mode === "rideau" && <span className="s-cine-streak" aria-hidden />}
              {i > 0 && mode === "portes" && <><span className="s-cine-door" aria-hidden /><span className="s-cine-door" aria-hidden /></>}
              {mag && i === 0 && (
                <div className={`s-mag-mast ${magWord ? "" : "no-word"}`} style={{ "--len": magWord.length } as CSSProperties} aria-hidden>
                  {magWord && <span className="s-display s-mag-word">{magWord}</span>}
                  <figure className="s-mag-card">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} {...responsive(src, "50vw")} alt="" referrerPolicy="no-referrer" decoding="async" fetchPriority="high" draggable={false} />
                  </figure>
                  <i className="s-mag-star" />
                </div>
              )}
            </div>
          );
        })}
        {children}
        {intro && (
          <div className="s-cine-video" aria-hidden>
            <video className="s-cine-video-bg" muted playsInline preload="auto" disablePictureInPicture />
            <video className="s-cine-video-main" src={intro.src} crossOrigin="anonymous" poster={intro.poster} muted playsInline preload="auto" disablePictureInPicture />
            <span className="s-cine-shade" />
            <p className="s-display s-cine-introtitle">{brand}</p>
            {introWords.length > 0 && (
              <div className="s-cine-words">
                {introWords.map((w, k) => (
                  <p key={k} data-word={k} className="s-cine-word">
                    <small>{String(k + 1).padStart(2, "0")} — {String(introWords.length).padStart(2, "0")}</small>
                    <span className="s-display">{w}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="s-cine-giants" aria-hidden>
          {giants.map((w, i) => w && <span key={i} data-giant={i} className="s-display">{w}</span>)}
        </div>
        <span className="s-cine-grain" aria-hidden />
        <span className="s-cine-vignette" aria-hidden />

        {/* Textes de chaque scène */}
        <div className="s-cine-texts">
          {scenes.map((s, i) => (
            <div key={i} data-scene={i} className={`s-cine-txt ${i === 0 ? "is-open on" : i % 2 ? "is-right" : "is-left"}`}>
              {look === "energie" ? (
                <p className="s-cine-label"><i>{"//"}</i> {two(i + 1)}. {s.kicker}</p>
              ) : (
                s.kicker && <p className="s-cine-kicker">{i > 0 && (mag ? <span className="s-cine-roman">N°{two(i + 1)}</span> : <span className="s-cine-roman">{ROMAN[i - 1]}</span>)}{s.kicker}</p>
              )}
              {i === 0
                ? <h1 className="s-display s-cine-title">{mag ? <MagLede text={s.title} chips={layers.slice(1, 3)} /> : <Words text={s.title} italicLast={look === "elegance" ? 2 : 0} />}</h1>
                : <h2 className="s-display s-cine-title"><Words text={s.title} italicLast={look === "energie" ? 0 : 2} /></h2>}
              {s.text && <p className="s-cine-text">{s.text}</p>}
              {i === 0 && cta && <a href={cta.href} className="s-btn s-cine-cta">{cta.label}</a>}
            </div>
          ))}
          {picks.length > 0 && (
            <div data-scene={last} className="s-cine-txt is-picks">
              {look === "energie"
                ? <p className="s-cine-label"><i>{"//"}</i> {two(last + 1)}. {picksTitle}</p>
                : <p className="s-cine-kicker">{picksTitle}</p>}
              <ul className="s-cine-picks" style={{ "--cols": Math.min(4, picks.length) } as CSSProperties}>
                {picks.map((p, k) => (
                  <li key={k} style={{ "--k": k } as CSSProperties}>
                    <span className="s-cine-pick-no">{two(k + 1)}</span>
                    <b className="s-display">{p.name}</b>
                    {p.text && <small>{p.text}</small>}
                    {p.price && <em>{p.price}</em>}
                  </li>
                ))}
              </ul>
              <div className="s-cine-end">
                {cta && <a href={cta.href} className="s-btn s-cine-cta">{cta.label}</a>}
                <button type="button" className="s-cine-more" onClick={skip}>{labels.more ?? "Voir la suite"} <i aria-hidden>↓</i></button>
              </div>
            </div>
          )}
        </div>

        {/* Habillage : repères, compteur, barre de progression */}
        {look === "energie" && (
          <div className="s-cine-hud" aria-hidden>
            <i className="tl" /><i className="tr" /><i className="bl" /><i className="br" />
            <span className="s-cine-clock">00:00:00</span>
          </div>
        )}
        <div className="s-cine-rail" aria-hidden>
          <span className="s-cine-count"><b>01</b>/{two(total)}</span>
          <span className="s-cine-ticks">{layers.map((_, i) => <i key={i} data-tick={i} className={i === 0 ? "on" : ""} />)}</span>
        </div>
        <div className="s-cine-bar" aria-hidden><i /></div>
        <button type="button" className="s-cine-skip" onClick={skip}>
          {labels.skip ?? "Passer l'intro"} <i aria-hidden>»</i>
        </button>
        <div className="s-cine-cue" aria-hidden><i className="s-cine-hand" /><span>{labels.scroll}</span><b>↓</b></div>
      </div>
      {/* Pour les lecteurs d'écran, le titre d'ouverture suffit ; le reste du site reprend les mêmes textes. */}
      <span hidden>{opening?.title}</span>
    </section>
  );
}
