"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { measureMarks } from "@/lib/site/video-frames";
import { scrollerOf } from "./CinemaHero";

/* Mode cinéma « vidéo seule » (09/12) : le haut du site est UNE vraie vidéo (faite par l'IA ou envoyée par le commerçant).
   - Mode « play » (par défaut) : elle se joue comme une vraie vidéo, bien fluide ; les mots suivent la vidéo, puis le titre et le bouton.
   - Mode « scroll » : elle avance quand on fait défiler (doigt, souris), ET toute seule si le visiteur ne touche à rien.
   - Le nom de chaque élément s'affiche au fil de la vidéo (« Avocat », « Steak »…), puis le titre et le bouton.
   - Les photos ne sont pas dans le film : elles restent dans la galerie du site.
   - Ordinateur : la vidéo (tournée en hauteur) est montrée entière dans un cadre au centre, sur un fond flou. */

type Props = {
  src: string;
  poster?: string;
  brand: string;
  words: string[];
  /** Moment (0 à 1) où chaque élément apparaît vraiment dans la vidéo (relevé par l'IA) ; sinon partage régulier. */
  marks?: number[];
  title: string;
  text: string;
  cta?: { label: string; href: string } | null;
  labels: { skip: string; scroll: string; replay: string };
  /** « play » : la vidéo se joue comme une vraie vidéo (fluide), le visiteur n'a rien à faire.
      « scroll » : elle avance au défilement (et toute seule si on ne touche à rien). */
  mode?: "auto" | "play" | "scroll" | "both";
  /** Version large (16:9) : sur ordinateur, elle remplit tout l'écran, le texte à gauche. */
  wide?: { src: string; poster: string };
  /** Titre et bouton visibles dès le début (vidéo du métier), au lieu d'attendre la fin du film. */
  open?: boolean;
  /** Petite mention en bas (« Vidéo d'illustration »). */
  note?: string;
  /** Ambiance « Moderne » : repères de cadrage aux coins de l'image. */
  tech?: boolean;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Sans geste du visiteur pendant ce temps, le film reprend tout seul. */
const IDLE_MS = 1600;

export function VideoFilm({ src: tall, poster, wide, open = false, note, tech = false, brand, words, marks, title, text, cta, labels, mode: chosen = "auto" }: Props) {
  const ref = useRef<HTMLElement>(null);
  const list = words.filter((w) => w.trim()).slice(0, 8);
  /** Longueur du film en « écrans » de défilement. */
  const L = open ? 1.8 : Math.max(1.6, 0.55 * list.length + 1);
  /** Début de chaque élément dans le film (0 à 1) : moments relevés sur la vraie vidéo, ou parts égales. */
  const starts = marks && marks.length === list.length ? marks : list.map((_, k) => k / Math.max(1, list.length));
  const startsKey = starts.join(",");
  const calibrated = Boolean(marks && marks.length === list.length);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = root.querySelector<HTMLElement>(".s-vf-stage")!;
    const video = root.querySelector<HTMLVideoElement>(".s-vf-main")!;
    // Une seule vidéo est téléchargée : la large sur ordinateur, celle en hauteur sur téléphone.
    const full = Boolean(wide) && stage.clientWidth > stage.clientHeight * 0.85;
    root.classList.toggle("is-full", full);
    if (full) root.classList.add("is-wide");
    const src = full ? wide!.src : tall;
    if (wide && video.getAttribute("src") !== src) { video.src = src; }
    const backdrop = root.querySelector<HTMLVideoElement>(".s-vf-bg");
    const brandEl = root.querySelector<HTMLElement>(".s-vf-brand");
    const end = root.querySelector<HTMLElement>(".s-vf-end");
    const bar = root.querySelector<HTMLElement>(".s-vf-bar i");
    const hint = root.querySelector<HTMLElement>(".s-vf-hint");
    const wordEls = Array.from(root.querySelectorAll<HTMLElement>("[data-vfw]"));
    const indexEls = Array.from(root.querySelectorAll<HTMLElement>("[data-vfi]"));
    const giantEl = root.querySelector<HTMLElement>(".s-vf-giant");
    const veil = root.querySelector<HTMLElement>(".s-vf-veil");
    // Décor de fêtes (neige…) : caché pendant que la vidéo d'ouverture est à l'écran, pour ne pas tomber sur le produit.
    const fx = new IntersectionObserver(([en]) => document.documentElement.classList.toggle("vf-on", en.isIntersecting && en.intersectionRatio > 0.3), { threshold: [0, 0.3, 0.6] });
    fx.observe(root.querySelector<HTMLElement>(".s-vf-stage")!);
    const stopFx = () => { fx.disconnect(); document.documentElement.classList.remove("vf-on"); };
    // « auto » : présentation sur téléphone et tablette, défilement à la souris sur ordinateur.
    const mode = chosen !== "auto" ? chosen : window.matchMedia("(hover: hover) and (pointer: fine)").matches && window.innerWidth >= 900 ? "scroll" : "play";
    if (reduce && open) { video.pause(); video.addEventListener("loadedmetadata", () => { video.currentTime = Math.max(0, video.duration - 0.1); }, { once: true }); return stopFx; }
    if (reduce) { root.classList.add("is-still"); return stopFx; } // Moins d'animations : la vidéo tourne simplement en boucle (version sans programme).

    const at0 = startsKey.split(",").map(Number);
    // Vidéo pas encore calée (calage fait dans l'éditeur) : on la cale ici même, en regardant où ça bouge.
    let alive = true;
    // Présentation : on attend le calage (3 s au plus, la 1re image est déjà affichée) avant de lancer la vidéo.
    let gate = calibrated || wordEls.length < 2;
    let onGate = () => {};
    const openGate = () => { if (!gate) { gate = true; onGate(); } };
    const gateTimer = window.setTimeout(openGate, 3000);
    if (!calibrated && wordEls.length >= 2) {
      measureMarks(src, wordEls.length).then((m) => {
        if (alive && m?.length === at0.length) m.forEach((x, k) => { at0[k] = x; });
        openGate();
      });
    }
    let scroller: HTMLElement | null = null;
    let frame = 0;
    let u = 0;
    const play = mode === "play";

    /** Dessine le film à l'instant u (0 = début, 1 = fin) : marque, mots, titre de fin, barre. */
    let lead = 0.015;
    let shown = -2;
    let lastSwap = 0;
    const draw = (at: number) => {
      u = at;
      const dd = video.duration;
      if (dd && Number.isFinite(dd)) lead = Math.min(0.03, 0.12 / dd);
      // Avec des mots (ingrédients), le nom ne s'affiche pas au début : il se mélangerait au 1er mot.
      if (brandEl) brandEl.style.opacity = wordEls.length || open ? "0" : String(clamp(1 - u * 3));
      if (hint) hint.style.opacity = String(clamp(1 - u * 10));
      if (wordEls.length) {
        // Un seul mot à la fois, TOUJOURS lisible : le mot de l'élément qu'on voit (dernier élément déjà arrivé, un tout petit
        // peu avant pour qu'on le lise quand il tombe). L'apparition est une petite animation, même si on défile très vite.
        const n = wordEls.length;
        let cur = 0;
        for (let k = 1; k < n; k++) if (u >= (at0[k] ?? k / n) - lead) cur = k;
        // Au défilement, les mots laissent la place au texte de fin.
        if (!play && u >= END_AT - 0.02) cur = -1;
        if (cur !== shown) {
          wordEls.forEach((el, k) => {
            const on = k === cur;
            // L'ancien mot disparaît TOUT DE SUITE (jamais deux mots à la fois, jamais un mot en retard sur l'image) ;
            // le nouveau arrive vite, plus vite encore si on défile vite.
            const quick = performance.now() - lastSwap < 400;
            el.style.transition = on ? (quick ? "opacity .1s ease-out, transform .14s ease-out, filter .1s" : "opacity .22s ease-out, transform .32s cubic-bezier(.2,.8,.2,1), filter .22s") : "none";
            el.style.opacity = on ? "1" : "0";
            el.style.transform = on ? "translateY(0)" : k < cur ? "translateY(-18px)" : "translateY(24px)";
            el.style.filter = on ? "blur(0)" : "blur(6px)";
          });
          shown = cur;
          lastSwap = performance.now();
        }
      }
      // Ordinateur : la liste des éléments à droite (celui qu'on voit est allumé) et le grand nom qui glisse derrière.
      if (indexEls.length) {
        let cur = 0;
        at0.forEach((a, k) => { if (u >= a - lead) cur = k; });
        indexEls.forEach((el, k) => { el.classList.toggle("is-on", k === cur); el.classList.toggle("is-past", k < cur); });
      }
      if (giantEl) giantEl.style.transform = `translate(calc(-50% + ${(0.5 - u) * 14}vw), -50%)`;
      if (end && !open) {
        const e = play ? (u >= 0.999 ? 1 : 0) : clamp((u - (wordEls.length ? END_AT : 0.55)) / 0.07);
        end.style.opacity = String(e);
        // Voile sombre derrière le texte de fin : le titre reste lisible au-dessus du produit.
        if (veil) veil.style.opacity = String(e);
        end.style.transform = `translateY(${(1 - e) * 26}px)`;
        end.style.pointerEvents = e > 0.6 ? "auto" : "none";
      }
      if (bar) bar.style.transform = `scaleX(${u})`;
      root.classList.toggle("is-end", u >= 0.98);
    };

    const measure = () => {
      scroller = scrollerOf(root);
      if (scroller) root.style.setProperty("--vf-vh", `${scroller.clientHeight}px`);
      else root.style.removeProperty("--vf-vh");
      // Bandeau du site collé en haut (ordinateur) : la vidéo se centre dans la place qui reste, sans être coupée.
      const hdr = root.closest(".site")?.querySelector<HTMLElement>("header");
      const pos = hdr ? getComputedStyle(hdr).position : "";
      root.style.setProperty("--vf-hdr", `${hdr && (pos === "fixed" || pos === "sticky" || pos === "absolute") ? hdr.offsetHeight : 0}px`);
      const isWide = stage.clientWidth > stage.clientHeight * 0.85;
      root.classList.toggle("is-wide", isWide);
      const frameEl = root.querySelector<HTMLElement>(".s-vf-frame");
      if (frameEl) root.style.setProperty("--vf-fw", `${frameEl.offsetWidth}px`);
      if (isWide && !full && backdrop && !backdrop.getAttribute("src") && !backdrop.getAttribute("poster")) {
        if (play) { backdrop.src = video.currentSrc || video.src; backdrop.loop = true; backdrop.play().catch(() => {}); }
        // Au défilement : fond flou FIXE (1re image), pas une 2e vidéo qui tourne — sur un ordinateur modeste, deux vidéos
        // + le flou rendaient le défilement lourd (saccades, surtout en remontant vite).
        else if (poster) backdrop.poster = poster;
        else { backdrop.preload = "metadata"; backdrop.src = video.currentSrc || video.src; }
      }
    };

    if (play) {
      // Le film tient dans l'écran, sous le bandeau du haut du site.
      const top0 = root.getBoundingClientRect().top - (scrollerOf(root)?.getBoundingClientRect().top ?? 0) + (scrollerOf(root)?.scrollTop ?? window.scrollY);
      if (top0 > 0 && top0 < 160) root.style.setProperty("--vf-top", `${Math.round(top0)}px`);
      // ——— Comme une vraie vidéo : le navigateur la joue lui-même, c'est parfaitement fluide. ———
      root.classList.add("is-play");
      video.loop = false;
      video.pause();
      video.currentTime = 0;
      let visible = false;
      const tick = () => {
        frame = requestAnimationFrame(tick);
        const d = video.duration;
        if (d && Number.isFinite(d)) draw(video.ended ? 1 : clamp(video.currentTime / d));
      };
      const start = () => { if (gate && visible && !video.ended) video.play().catch(() => {}); };
      onGate = start;
      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting && en.intersectionRatio >= 0.45;
        if (visible) start(); else video.pause();
      }, { threshold: [0, 0.45, 0.8] });
      io.observe(stage);
      const onEnded = () => draw(1);
      video.addEventListener("ended", onEnded);
      const replay = root.querySelector<HTMLButtonElement>(".s-vf-replay");
      const again = () => { video.currentTime = 0; draw(0); video.play().catch(() => {}); };
      replay?.addEventListener("click", again);
      const onResize = () => measure();
      measure();
      draw(0);
      frame = requestAnimationFrame(tick);
      window.addEventListener("resize", onResize);
      const ro = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;
      ro?.observe(stage);
      return () => {
        alive = false;
        window.clearTimeout(gateTimer);
        io.disconnect();
        video.removeEventListener("ended", onEnded);
        replay?.removeEventListener("click", again);
        window.removeEventListener("resize", onResize);
        ro?.disconnect();
        cancelAnimationFrame(frame);
        root.classList.remove("is-play");
        stopFx();
      };
    }

    // ——— Au défilement, en rythme ———
    // Chaque étape du défilement JOUE la vidéo jusqu'à l'étape suivante (lecture normale, donc fluide),
    // au lieu de sauter d'image en image. Si on remonte, la vidéo revient à l'étape d'avant.
    // « both » : en plus, si le visiteur ne touche à rien, la vidéo se joue en entier toute seule.
    root.classList.add("is-live");
    video.loop = false;
    video.pause();
    const prime = () => { video.play().then(() => video.pause()).catch(() => {}); };
    if (video.readyState >= 2) prime(); else video.addEventListener("loadeddata", prime, { once: true });
    // La vidéo entière est chargée d'un coup en mémoire : les retours en arrière sont instantanés.
    let blobUrl = "";
    const ctrl = new AbortController();
    fetch(src, { signal: ctrl.signal }).then((r) => (r.ok ? r.blob() : null)).then((b) => {
      if (!b) return;
      const t = video.currentTime;
      blobUrl = URL.createObjectURL(b);
      video.src = blobUrl;
      video.addEventListener("loadedmetadata", () => { video.currentTime = t; }, { once: true });
      grab(blobUrl);
    }).catch(() => {});

    // ——— Images prêtes à l'avance (défilement TRÈS rapide, dans les 2 sens) ———
    // Une vidéo ne sait pas sauter instantanément n'importe où (surtout en arrière) : elle doit redécoder.
    // On prépare donc en tâche de fond une petite image tous les 1/12 s. Quand le visiteur défile très vite ou remonte,
    // ces images s'affichent tout de suite par-dessus la vidéo (comme un flip-book) ; dès qu'il s'arrête, la vraie vidéo
    // (nette) reprend la main à la même image.
    const FPS = 12;
    const seq = root.querySelector<HTMLCanvasElement>(".s-vf-seq");
    const ctx2d = seq?.getContext("2d") ?? null;
    // Images gardées en JPEG (légères, ≈ 60 Ko) à la taille réelle du cadre : NETTES. On ne décode que celles qu'on montre.
    let pics: (Blob | undefined)[] = [];
    let picsReady = false;
    /** Images déjà prêtes depuis le début (on s'en sert sans attendre la fin de la préparation). */
    let upTo = 0;
    const decoded = new Map<number, ImageBitmap>();
    let decoding = false;
    let grabber: HTMLVideoElement | null = null;
    const grab = (url: string) => {
      if (!seq || !ctx2d || !("createImageBitmap" in window)) return;
      // Images prises en faisant AVANCER une vidéo cachée image par image (« seek » puis copie). Ça ne dépend pas de l'affichage
      // de la vidéo cachée : certains navigateurs ne décodent pas une vidéo invisible qui se joue (le flip-book ne se faisait jamais).
      const g = document.createElement("video");
      grabber = g;
      g.muted = true; g.playsInline = true; g.preload = "auto"; g.src = url;
      g.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1";
      document.body.appendChild(g);
      let w = 0, h = 0, n = 0, i = 0;
      const c = document.createElement("canvas");
      const cx = c.getContext("2d");
      const done = () => {
        if (!alive) return;
        let last: Blob | undefined;
        for (let k = 0; k < n; k++) { if (pics[k]) last = pics[k]; else pics[k] = last; }
        for (let k = n - 1; k >= 0; k--) { if (pics[k]) last = pics[k]; else pics[k] = last; }
        picsReady = n > 0 && pics.every(Boolean);
        g.removeAttribute("src"); g.load(); g.remove(); grabber = null;
      };
      const next = () => {
        if (!alive) return;
        if (i >= n) { done(); return; }
        g.currentTime = Math.min(g.duration - 0.02, i / FPS);
      };
      const onSeeked = () => {
        if (!alive || !cx) return;
        const k = i;
        try { cx.drawImage(g, 0, 0, w, h); } catch { /* image pas prête : trou rempli plus tard */ }
        c.toBlob((bl) => { if (alive && bl) { pics[k] = bl; if (k === upTo) upTo = k + 1; } i++; next(); }, "image/jpeg", 0.88);
      };
      g.addEventListener("seeked", onSeeked);
      g.addEventListener("loadeddata", () => {
        const d = g.duration;
        if (!d || !Number.isFinite(d) || !g.videoWidth) return;
        n = Math.ceil(d * FPS) + 1;
        pics = new Array(n);
        // Taille réelle du cadre à l'écran (écran net / Retina compris), jamais plus que la vidéo elle-même.
        const fr = root.querySelector<HTMLElement>(".s-vf-frame");
        const need = Math.max(960, Math.round((fr?.offsetHeight || 900) * (window.devicePixelRatio || 1)));
        const sc = Math.min(1, Math.min(need, 1920) / Math.max(g.videoWidth, g.videoHeight));
        w = Math.round(g.videoWidth * sc); h = Math.round(g.videoHeight * sc);
        c.width = w; c.height = h;
        seq.width = w; seq.height = h;
        next();
      }, { once: true });
    };

    // Une étape de défilement = un élément de plus dans la vidéo (le mot affiché correspond toujours à l'image).
    const run = () => Math.max(1, root.offsetHeight - stage.offsetHeight);
    const offset = () => {
      const r = root.getBoundingClientRect();
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      return top - r.top; // pixels déjà parcourus dans le film
    };
    let target = 0; // où la vidéo doit aller (secondes)
    onGate = () => aim();
    let auto = false; // « both » : la vidéo se joue en entier toute seule
    let autoDone = false;
    const aim = () => {
      const d = video.duration;
      if (!d || !Number.isFinite(d)) return;
      // Calage en cours (2,5 s au plus) : on ne part pas sur de mauvais moments, sinon la vidéo reculerait ensuite.
      if (!gate) { target = 0; return; }
      const at = clamp(offset() / run());
      // La vidéo suit la molette EN CONTINU : chaque élément a la même part du défilement (moments calés sur la vraie vidéo),
      // la vidéo se joue pour rattraper (fluide) et s'arrête nette quand on s'arrête.
      const n = wordEls.length;
      const sh = (j: number) => (j <= 0 ? 0 : j >= n ? 1 : Math.max(0, (at0[j] ?? j / n) - lead));
      let fromScroll = d * at;
      if (n >= 2) {
        const pos = Math.min(n - 1e-6, at * n), k = Math.floor(pos);
        fromScroll = d * (sh(k) + (sh(k + 1) - sh(k)) * (pos - k));
      }
      if (at >= 0.995) fromScroll = d;
      target = auto ? Math.max(fromScroll, d) : fromScroll;
    };
    // Flip-book : true pendant un défilement très rapide ou une remontée (les images prêtes s'affichent), disp = instant montré.
    let flip = false;
    let disp = 0;
    let lastNow = performance.now();
    let shownPic = -1;
    let lastT = 0;
    const showSeq = (on: boolean) => { if (seq) seq.style.opacity = on ? "1" : "0"; };
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const d = video.duration;
      if (!d || !Number.isFinite(d)) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      const t = video.currentTime;
      const stop = Math.min(target, d - 0.05);
      const has = (x: number) => picsReady || Math.round(x * FPS) < upTo;
      if (ctx2d && !auto && (flip || (has(stop) && has(t)))) {
        // Très en retard, ou on remonte : flip-book (instantané), la vidéo attend.
        if (!flip && (stop > t + 0.35 || stop < t - 0.08)) { flip = true; disp = t; video.pause(); }
        if (flip) {
          // Rattrape le défilement en douceur (≈ 0,15 s), quelle que soit la vitesse et le sens.
          disp += (stop - disp) * Math.min(1, dt * 14);
          if (Math.abs(stop - disp) < 0.01) disp = stop;
          // Image pas encore préparée (tout début) : la dernière prête.
          const i = Math.max(0, Math.min(picsReady ? pics.length - 1 : upTo - 1, Math.round(disp * FPS)));
          if (i !== shownPic) {
            const b = decoded.get(i);
            if (b) { ctx2d.drawImage(b, 0, 0, seq!.width, seq!.height); shownPic = i; }
            else if (!decoding && pics[i]) {
              // Décodage de l'image voulue (quelques ms) ; en attendant, la précédente reste affichée.
              decoding = true;
              createImageBitmap(pics[i]!).then((bm) => {
                decoding = false;
                if (!alive) { bm.close(); return; }
                decoded.set(i, bm);
                if (decoded.size > 16) { const k = decoded.keys().next().value as number; decoded.get(k)?.close(); decoded.delete(k); }
              }).catch(() => { decoding = false; });
            }
          }
          showSeq(true);
          if (disp === stop) {
            // Arrivé : la vraie vidéo se met à la même image, puis reprend la main (nette).
            if (Math.abs(t - stop) > 0.04 && !video.seeking) video.currentTime = stop;
            else if (!video.seeking && video.readyState >= 2) { flip = false; showSeq(false); lastT = video.currentTime; }
          }
          // Les mots suivent l'image vraiment affichée.
          const seen = shownPic >= 0 ? shownPic / FPS : disp;
          draw(seen >= d - 0.06 ? 1 : clamp(seen / d));
          return;
        }
      }
      if (t < stop - 1 && !auto && !video.seeking) {
        // Très en retard (défilement très rapide) : on saute presque jusqu'au but (vidéo en mémoire, c'est instantané), puis on joue la fin.
        video.currentTime = stop - 0.35;
      } else if (t < stop - 0.03) {
        // En retard : on joue, plus vite si le visiteur a beaucoup défilé d'un coup (rattrapage en ≈ 0,4 s).
        const rate = auto ? 1 : clamp((stop - t) * 2.6, 0.6, 3);
        if (Math.abs(video.playbackRate - rate) > 0.04) video.playbackRate = rate;
        if (video.paused) video.play().catch(() => {});
      } else if (t > stop + 0.08 && !auto) {
        // On remonte : un seul saut droit au but (chaque saut en arrière redécode la vidéo depuis le début du plan :
        // plusieurs petits sauts étaient lents quand on remontait vite).
        if (!video.paused) video.pause();
        if (!video.seeking) video.currentTime = stop;
      } else if (!video.paused && (t >= stop || !auto)) {
        video.pause();
      }
      // Même échelle que les moments calés (t / durée) ; tout au bout de la vidéo = fin du film.
      // Pendant un saut de la vidéo, l'image affichée est encore l'ancienne : les mots restent sur l'image qu'on VOIT.
      if (!video.seeking) lastT = t;
      draw(lastT >= d - 0.06 ? 1 : clamp(lastT / d));
      if (auto && !autoDone && t >= d - 0.1) {
        autoDone = true;
        // Fin de la présentation : on amène le visiteur à la fin du film, la suite du site est juste en dessous.
        const r = root.getBoundingClientRect();
        const top = scroller ? scroller.getBoundingClientRect().top : 0;
        const by = r.bottom - top - stage.offsetHeight;
        if (by > 2) (scroller ?? window).scrollBy({ top: by, behavior: "smooth" });
      }
    };
    const onScroll = () => aim();
    const listen = () => {
      // Dans l'éditeur, l'aperçu peut être caché au départ (téléphone, onglet « Voir ») : on rebranche l'écoute quand il apparaît.
      const next: HTMLElement | Window = scroller ?? window;
      if (next !== listenOn) {
        listenOn?.removeEventListener("scroll", onScroll);
        next.addEventListener("scroll", onScroll, { passive: true });
        listenOn = next;
      }
    };
    let listenOn: HTMLElement | Window | null = null;
    const onResize = () => { measure(); listen(); aim(); };

    // « both » : sans geste du visiteur pendant un moment, la présentation se joue en entier.
    let lastInput = performance.now();
    const touch = () => { lastInput = performance.now(); };
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    if (mode === "both") inputs.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const idle = mode === "both" ? window.setInterval(() => {
      if (auto || document.hidden || performance.now() - lastInput < IDLE_MS) return;
      const r = root.getBoundingClientRect();
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      const h = stage.offsetHeight;
      if (r.top - top > h * 0.4 || r.bottom - top < h * 0.6) return; // film pas (assez) à l'écran
      auto = true;
      aim();
    }, 250) : 0;

    measure();
    listen();
    aim();
    frame = requestAnimationFrame(loop);
    window.addEventListener("resize", onResize);
    const ro = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    return () => {
      alive = false;
      window.clearTimeout(gateTimer);
      ctrl.abort();
      if (grabber) { grabber.pause(); grabber.remove(); }
      decoded.forEach((b) => b.close());
      decoded.clear();
      pics = [];
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      listenOn?.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      inputs.forEach((e) => window.removeEventListener(e, touch));
      window.clearInterval(idle);
      ro?.disconnect();
      cancelAnimationFrame(frame);
      root.classList.remove("is-live");
      stopFx();
    };
  }, [tall, wide, open, poster, list.length, chosen, startsKey, calibrated]);

  /** « Passer l'intro » : descend directement à la suite du site. */
  const skip = () => {
    const root = ref.current;
    if (!root) return;
    const sc = scrollerOf(root);
    const r = root.getBoundingClientRect();
    const top = sc ? sc.getBoundingClientRect().top : 0;
    (sc ?? window).scrollBy({ top: r.bottom - top - 1, behavior: "smooth" });
  };

  return (
    <section ref={ref} id="top" className={`s-vf ${open ? "is-open" : ""} ${tech ? "is-tech" : ""}`} style={{ "--vf-len": L } as CSSProperties} aria-label={brand}>
      <style>{VF_CSS}</style>
      <div className="s-vf-stage">
        <video className="s-vf-bg" muted playsInline preload="auto" disablePictureInPicture aria-hidden />
        <p className="s-display s-vf-giant" aria-hidden>{brand}</p>
        <div className="s-vf-frame">
          {wide && (
            <picture className="s-vf-still">
              <source media="(min-aspect-ratio: 1/1)" srcSet={wide.poster} />
              <img src={poster} alt="" fetchPriority="high" />
            </picture>
          )}
          <video className="s-vf-main" src={wide ? undefined : tall} crossOrigin="anonymous" poster={wide ? undefined : poster || undefined} muted playsInline autoPlay={!wide} loop preload="auto" disablePictureInPicture aria-hidden />
          <canvas className="s-vf-seq" aria-hidden />
          <span className="s-vf-shade" aria-hidden />
          <span className="s-vf-veil" aria-hidden />
        </div>
        <p className="s-display s-vf-brand">{brand}</p>
        {list.length > 0 && (
          <div className="s-vf-words" aria-hidden>
            {list.map((w, k) => (
              <p key={k} data-vfw={k} className="s-vf-word">
                <small>{String(k + 1).padStart(2, "0")} — {String(list.length).padStart(2, "0")}</small>
                <span className="s-display">{w}</span>
              </p>
            ))}
          </div>
        )}
        {list.length > 1 && (
          <ol className="s-vf-index" aria-hidden>
            {list.map((w, k) => <li key={k} data-vfi={k}><small>{String(k + 1).padStart(2, "0")}</small>{w}</li>)}
          </ol>
        )}
        <div className="s-vf-end">
          <h1 className="s-display">{title}</h1>
          {text && <p>{text}</p>}
          {cta && <a href={cta.href} className="s-btn">{cta.label}</a>}
        </div>
        {note && <small className="s-vf-note">{note}</small>}
        <span className="s-vf-hint" aria-hidden>{labels.scroll} <i>↓</i></span>
        <button type="button" className="s-vf-replay">↻ {labels.replay}</button>
        <button type="button" className="s-vf-skip" onClick={skip}>{labels.skip} <i aria-hidden>»</i></button>
        <span className="s-vf-bar" aria-hidden><i /></span>
      </div>
    </section>
  );
}

/** Moment du film où arrive le texte de fin (le dernier élément a eu le temps de se poser). */
const END_AT = 0.92;

const VF_CSS = `
html.vf-on .fx-rain{opacity:0}
.fx-rain{transition:opacity .6s}
.site .s-vf.is-play .s-vf-end,.site .s-vf.is-play .s-vf-veil{transition:opacity .7s ease,transform .7s ease}
.site .s-vf-words{transition:opacity .5s}
.site .s-vf.is-play.is-end .s-vf-words{opacity:0}
.site .s-vf-veil{position:absolute;inset:0;pointer-events:none;opacity:0;background:linear-gradient(180deg,rgba(0,0,0,.08) 0%,rgba(0,0,0,.12) 38%,rgba(0,0,0,.72) 62%,rgba(0,0,0,.93) 100%)}
.site .s-vf.is-wide .s-vf-veil{background:rgba(0,0,0,.35)}
.site .s-vf{position:relative;background:#050505;color:#fff;--vf-h:var(--vf-vh,100svh)}
.site .s-vf-stage{position:relative;height:max(560px,var(--vf-h));overflow:hidden;isolation:isolate}
.site .s-vf.is-live{height:calc(var(--vf-h) * (1 + var(--vf-len)))}
.site .s-vf.is-live .s-vf-stage{position:sticky;top:0;height:var(--vf-h);min-height:0}
.site .s-vf-frame{position:absolute;inset:0;overflow:hidden}
.site .s-vf video{display:block;width:100%;height:100%;object-fit:cover}
.site .s-vf-bg{display:none}
.site .s-vf-seq{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;pointer-events:none}
.site .s-vf:not(.is-live) .s-vf-seq{display:none}
.site .s-vf-shade{position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 26%,rgba(0,0,0,0) 55%,rgba(0,0,0,.78) 100%)}
.site .s-vf-brand{position:absolute;left:var(--pad);right:var(--pad);bottom:calc(64px + 6svh);margin:0;text-align:center;font-size:clamp(40px,11cqi,110px);line-height:.95;letter-spacing:-.02em;text-shadow:0 4px 40px rgba(0,0,0,.45);animation:s-vf-in 1.6s cubic-bezier(.2,.7,.2,1) both}
.site .s-vf.is-live .s-vf-brand{animation:none}
@keyframes s-vf-in{from{opacity:0;transform:translateY(24px);filter:blur(8px)}}
.site .s-vf-words{position:absolute;left:var(--pad);right:var(--pad);bottom:calc(64px + 6svh);height:clamp(70px,22cqi,160px);pointer-events:none}
.site .s-vf-word{position:absolute;inset:auto 0 0 0;margin:0;opacity:0;text-align:center;will-change:opacity,transform}
.site .s-vf-word small{display:block;margin-bottom:8px;font-size:11px;letter-spacing:.3em;opacity:.75;font-variant-numeric:tabular-nums}
.site .s-vf-word small::before,.site .s-vf-word small::after{content:"";display:inline-block;vertical-align:middle;width:22px;height:1px;margin:0 10px;background:var(--accent,#ff5b1f)}
.site .s-vf-word span{display:block;font-size:clamp(34px,10cqi,96px);line-height:.95;letter-spacing:-.02em;text-shadow:0 2px 6px rgba(0,0,0,.55),0 4px 40px rgba(0,0,0,.7)}
.site .s-vf-end{position:absolute;left:var(--pad);right:var(--pad);bottom:calc(56px + 5svh);text-align:center;opacity:0;pointer-events:none}
.site .s-vf-end h1{margin:0 auto;max-width:16ch;font-size:clamp(34px,9cqi,84px);line-height:1;letter-spacing:-.02em;text-shadow:0 4px 40px rgba(0,0,0,.5)}
.site .s-vf-end p{margin:14px auto 0;max-width:40ch;font-size:15px;opacity:.85}
.site .s-vf-end .s-btn{margin-top:20px}
.site .s-vf-hint{position:absolute;left:50%;bottom:22px;translate:-50% 0;font-size:10px;letter-spacing:.3em;text-transform:uppercase;opacity:.8;pointer-events:none}
.site .s-vf:not(.is-live):not(.is-play) .s-vf-hint,.site .s-vf:not(.is-live):not(.is-play) .s-vf-skip,.site .s-vf:not(.is-live):not(.is-play) .s-vf-bar{display:none}
.site .s-vf-hint i{display:inline-block;font-style:normal;animation:s-vf-bob 1.6s ease-in-out infinite}
@keyframes s-vf-bob{50%{transform:translateY(4px)}}
.site .s-vf-skip{position:absolute;z-index:5;left:var(--pad);top:calc(70px + 3svh);display:inline-flex;align-items:center;gap:8px;padding:8px 12px 8px 14px;border-radius:99px;cursor:pointer;
  font:600 10px/1 inherit;font-family:inherit;letter-spacing:.14em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:opacity .4s}
.site .s-vf-skip i{font-style:normal}
.site .s-vf.is-end .s-vf-skip{opacity:0;pointer-events:none}
.site .s-vf-bar{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.12)}
.site .s-vf-bar i{position:absolute;inset:0;transform-origin:left;transform:scaleX(0);background:var(--accent,#ff5b1f)}
/* Ordinateur : la vidéo entière dans un cadre au centre, pas trop grande, sur un fond flou fait de la même vidéo. */
.site .s-vf.is-wide .s-vf-bg{display:block;position:absolute;inset:0;filter:blur(48px) brightness(.4) saturate(1.2);transform:scale(1.25)}
.site .s-vf.is-wide .s-vf-frame{inset:auto;left:50%;top:50%;translate:-50% -50%;height:min(84%,880px);aspect-ratio:9/16;border-radius:22px;box-shadow:0 40px 120px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.08)}
.site .s-vf.is-wide .s-vf-brand,.site .s-vf.is-wide .s-vf-words,.site .s-vf.is-wide .s-vf-end{left:auto;right:calc(50% + var(--vf-fw,300px) / 2 + 48px);width:min(520px,calc(50% - var(--vf-fw,300px) / 2 - 48px - var(--pad)));text-align:right;bottom:auto;top:50%;translate:0 -50%}
.site .s-vf.is-wide .s-vf-words{height:160px}
.site .s-vf.is-wide .s-vf-word{text-align:right}
.site .s-vf.is-wide .s-vf-end h1{margin-right:0;max-width:none;font-size:clamp(32px,4.4vw,68px)}
.site .s-vf.is-wide .s-vf-word span{font-size:clamp(34px,5vw,80px)}
.site .s-vf.is-wide .s-vf-end p{margin-right:0}
.site .s-vf.is-wide .s-vf-skip{left:auto;right:var(--pad);top:auto;bottom:26px}
/* Ordinateur, plus spectaculaire : grand nom en contour qui glisse derrière la vidéo, cadre plus grand avec halo,
   liste des éléments à droite qui s'allument au fil de la vidéo. */
.site .s-vf-giant,.site .s-vf-index{display:none}
.site .s-vf.is-wide .s-vf-giant{display:block;position:absolute;z-index:0;left:50%;top:50%;margin:0;white-space:nowrap;pointer-events:none;
  font-size:clamp(120px,19vw,320px);line-height:.9;letter-spacing:-.03em;color:transparent;-webkit-text-stroke:1.5px rgba(255,255,255,.16);transform:translate(-50%,-50%);will-change:transform}
.site .s-vf.is-wide .s-vf-frame{top:calc(50% + var(--vf-hdr,0px) / 2);height:min(calc(88% - var(--vf-hdr,0px)),940px);box-shadow:0 50px 140px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.1),0 0 120px -20px var(--accent,#ff5b1f)}
.site .s-vf.is-wide .s-vf-word span{font-size:clamp(38px,5vw,96px);overflow-wrap:break-word;text-wrap:balance}
.site .s-vf.is-wide .s-vf-words{height:200px}
.site .s-vf.is-wide .s-vf-index{display:block;position:absolute;z-index:2;left:calc(50% + var(--vf-fw,300px) / 2 + 56px);top:50%;translate:0 -50%;margin:0;padding:0;list-style:none;transition:opacity .6s}
.site .s-vf-index li{display:flex;align-items:baseline;gap:14px;padding:9px 0;font-size:clamp(15px,1.25vw,20px);letter-spacing:.02em;color:rgba(255,255,255,.38);transition:color .5s,transform .5s;border-bottom:1px solid rgba(255,255,255,.08)}
.site .s-vf-index li small{font-size:10px;letter-spacing:.2em;font-variant-numeric:tabular-nums;opacity:.8}
.site .s-vf-index li.is-past{color:rgba(255,255,255,.7)}
.site .s-vf-index li.is-on{color:#fff;transform:translateX(10px)}
.site .s-vf-index li.is-on small{color:var(--accent,#ff5b1f);opacity:1}
.site .s-vf.is-end .s-vf-index li{color:rgba(255,255,255,.7);transform:none}
.site .s-vf.is-wide .s-vf-index li{opacity:0;transform:translateY(12px);transition:opacity .5s,transform .5s,color .5s}
.site .s-vf.is-wide .s-vf-index li.is-on,.site .s-vf.is-wide .s-vf-index li.is-past,.site .s-vf.is-wide.is-end .s-vf-index li{opacity:1;transform:none}
.site .s-vf.is-wide .s-vf-index li.is-on{transform:translateX(10px)}
/* Téléphone : au-dessus de la barre « Réserver · Appeler » du bas. */
.site .s-vf:not(.is-wide) .s-vf-end{bottom:calc(92px + 4svh)}
.site .s-vf:not(.is-wide) .s-vf-end h1{font-size:clamp(30px,8.4cqi,64px)}
.site .s-vf:not(.is-wide) .s-vf-end p{font-size:14px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.site .s-vf:not(.is-wide) .s-vf-words,.site .s-vf:not(.is-wide) .s-vf-brand{bottom:calc(100px + 5svh)}
/* Mode « vidéo » : un seul écran, la vidéo se joue toute seule. */
.site .s-vf.is-play .s-vf-stage{height:calc(var(--vf-h) - var(--vf-top,0px));min-height:420px}
.site .s-vf.is-play .s-vf-brand{animation:none}
.site .s-vf.is-play .s-vf-hint{display:none}
.site .s-vf-replay{display:none;position:absolute;z-index:5;left:var(--pad);top:calc(70px + 3svh);padding:8px 14px;border-radius:99px;cursor:pointer;font:600 10px/1 inherit;font-family:inherit;letter-spacing:.14em;text-transform:uppercase;color:#fff;background:rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.site .s-vf.is-play.is-end .s-vf-replay{display:inline-block}
.site .s-vf.is-wide .s-vf-replay{left:auto;right:var(--pad);top:auto;bottom:26px}
/* Sans programme (site téléchargé) ou « moins d'animations » : le texte tout de suite. Pas pendant le chargement (sinon il clignote). */
@media (scripting:none){.site .s-vf:not(.is-live):not(.is-play) .s-vf-end{opacity:1;pointer-events:auto}}
.site .s-vf.is-still .s-vf-end{opacity:1;pointer-events:auto}
.site .s-vf:not(.is-live):not(.is-play) .s-vf-brand{display:none}
/* Vidéo du métier : le titre est là dès la première seconde. */
.site .s-vf-still,.site .s-vf-still img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.site .s-vf-still~video{position:relative}
.site .s-vf.is-open .s-vf-end{opacity:1;pointer-events:auto}
.site .s-vf.is-open .s-vf-brand,.site .s-vf.is-open .s-vf-veil{display:none}
.site .s-vf-note{position:absolute;z-index:3;right:var(--pad);top:16px;font-size:11px;color:rgba(255,255,255,.72)}
/* Téléphone : le produit en haut, fondu dans le noir, et le texte dessous (jamais par-dessus). */
.site .s-vf.is-open:not(.is-wide) .s-vf-frame{bottom:auto;height:64%;-webkit-mask-image:linear-gradient(#000 80%,transparent);mask-image:linear-gradient(#000 80%,transparent)}
.site .s-vf.is-open:not(.is-wide) .s-vf-frame :is(video,img,canvas){object-position:50% 68%}
.site .s-vf.s-vf.is-open.is-play .s-vf-skip{display:none}
.site .s-vf.is-open:not(.is-wide) .s-vf-replay{top:10px}
/* Ordinateur : la vidéo large remplit l'écran, texte à gauche. */
.site .s-vf.is-wide.is-full .s-vf-frame{inset:0;left:0;top:0;translate:none;width:100%;height:100%;aspect-ratio:auto;border-radius:0;box-shadow:none}
.site .s-vf.is-wide.is-full :is(.s-vf-giant,.s-vf-bg,.s-vf-index){display:none}
.site .s-vf.is-wide.is-full .s-vf-shade{background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,transparent 18%,transparent 80%,rgba(0,0,0,.45) 100%)}
.site .s-vf.is-wide.is-full .s-vf-end{left:var(--pad);right:auto;width:44%;text-align:left}
.site .s-vf.is-wide.is-full .s-vf-end h1{margin:0;font-size:clamp(38px,5.2vw,92px);text-wrap:balance}
.site .s-vf.is-wide.is-full .s-vf-end p{margin:22px 0 0;font-size:clamp(15px,1.2vw,19px);line-height:1.55}
.site .s-vf.is-wide.is-full .s-vf-end .s-btn{margin-top:30px}
.site .s-vf.is-tech .s-vf-frame::after{content:"";position:absolute;inset:clamp(18px,3vw,44px);pointer-events:none;--k:rgba(255,255,255,.6);
  background:linear-gradient(var(--k),var(--k)) 0 0/26px 1px,linear-gradient(var(--k),var(--k)) 0 0/1px 26px,linear-gradient(var(--k),var(--k)) 100% 0/26px 1px,linear-gradient(var(--k),var(--k)) 100% 0/1px 26px;background-repeat:no-repeat}
@media (prefers-reduced-motion:reduce){.site .s-vf-brand,.site .s-vf-hint i{animation:none}}
`;
