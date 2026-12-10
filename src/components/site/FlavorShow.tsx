"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { scrollerOf } from "./CinemaHero";

/* Mode cinéma « Défilé des saveurs » (10/12) : comme les sites de pizzerias « à 2500 $ ».
   Un produit à la fois en grand au centre (burger, pizza, gâteau…), son nom en lettres géantes derrière,
   la couleur du fond qui change à chaque produit, le numéro, la description, le prix et le bouton.
   - Ordinateur : chaque geste de défilement passe au produit suivant (en douceur, jamais saccadé).
   - Téléphone : les produits défilent tout seuls comme une présentation ; on peut aussi glisser ou toucher les points. */

export type Flavor = { name: string; text: string; price: string; photo: string; color: string };

type Props = {
  items: Flavor[];
  brand: string;
  cta?: { label: string; href: string } | null;
  labels: { skip: string; next: string };
  mode?: "auto" | "play" | "scroll" | "both";
};

/** Couleurs de fond proposées, dans l'ordre (comme une boîte de pastels). */
export const FLAVOR_COLORS = ["#f2b632", "#d7263d", "#2f9e44", "#6b3420", "#2b3a55", "#e8590c", "#7048e8", "#0c8599"];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const light = (hex: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
};
const AUTO_MS = 3200;

export function FlavorShow({ items, brand, cta, labels, mode: chosen = "auto" }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [idx, setIdx] = useState(0);
  const [scroll, setScroll] = useState(false);
  const n = items.length;

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mode = chosen !== "auto" ? chosen : window.matchMedia("(hover: hover) and (pointer: fine)").matches && window.innerWidth >= 900 ? "scroll" : "play";
    const stage = root.querySelector<HTMLElement>(".s-fs-stage")!;
    let scroller: HTMLElement | null = null;
    const measure = () => {
      scroller = scrollerOf(root);
      if (scroller) root.style.setProperty("--fs-vh", `${scroller.clientHeight}px`);
      else root.style.removeProperty("--fs-vh");
      const hdr = root.closest(".site")?.querySelector<HTMLElement>("header");
      const pos = hdr ? getComputedStyle(hdr).position : "";
      root.style.setProperty("--fs-hdr", `${hdr && (pos === "fixed" || pos === "sticky") ? hdr.offsetHeight : 0}px`);
      // Bandeau du site posé par-dessus le haut du défilé (téléphone) : on laisse sa place.
      const over = hdr ? hdr.getBoundingClientRect().bottom - root.getBoundingClientRect().top : 0;
      root.style.setProperty("--fs-top", `${over > 0 && over < 200 && pos !== "fixed" && pos !== "sticky" ? Math.round(over) : 0}px`);
    };
    measure();

    if (mode === "scroll" || mode === "both") {
      // ——— Ordinateur : une étape de défilement = un produit. ———
      setScroll(true);
      let on: HTMLElement | Window | null = null;
      const pick = () => {
        const r = root.getBoundingClientRect();
        const top = scroller ? scroller.getBoundingClientRect().top : 0;
        const run = Math.max(1, root.offsetHeight - stage.offsetHeight);
        const at = clamp((top - r.top) / run);
        setIdx(Math.min(n - 1, Math.floor(at * n * 0.999 + 0.15)));
      };
      const listen = () => {
        const next: HTMLElement | Window = scroller ?? window;
        if (next !== on) { on?.removeEventListener("scroll", pick); next.addEventListener("scroll", pick, { passive: true }); on = next; }
      };
      const onResize = () => { measure(); listen(); pick(); };
      listen();
      pick();
      window.addEventListener("resize", onResize);
      const ro = "ResizeObserver" in window ? new ResizeObserver(onResize) : null;
      ro?.observe(stage);
      return () => { on?.removeEventListener("scroll", pick); window.removeEventListener("resize", onResize); ro?.disconnect(); };
    }

    // ——— Téléphone : présentation qui avance toute seule (on peut glisser ou toucher les points). ———
    setScroll(false);
    if (reduce) return;
    let visible = false;
    let last = performance.now();
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting && en.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] });
    io.observe(stage);
    const timer = window.setInterval(() => {
      if (!visible || document.hidden || performance.now() - last < AUTO_MS) return;
      last = performance.now();
      setIdx((k) => (k + 1) % n);
    }, 250);
    let x0 = 0;
    const down = (e: TouchEvent) => { x0 = e.touches[0]?.clientX ?? 0; };
    const up = (e: TouchEvent) => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - x0;
      if (Math.abs(dx) < 40) return;
      last = performance.now();
      setIdx((k) => (k + (dx < 0 ? 1 : n - 1)) % n);
    };
    stage.addEventListener("touchstart", down, { passive: true });
    stage.addEventListener("touchend", up, { passive: true });
    const tap = () => { last = performance.now(); };
    stage.addEventListener("click", tap);
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
      stage.removeEventListener("touchstart", down);
      stage.removeEventListener("touchend", up);
      stage.removeEventListener("click", tap);
      window.removeEventListener("resize", onResize);
    };
  }, [chosen, n]);

  const cur = items[idx] ?? items[0];
  const color = cur?.color || FLAVOR_COLORS[idx % FLAVOR_COLORS.length];
  const dark = light(color);

  /** Aller à un produit : au défilement, on descend jusqu'à son étape ; en présentation, on y va directement. */
  const go = (k: number) => {
    const root = ref.current;
    if (!root) return;
    if (!scroll) { setIdx(k); return; }
    const sc = scrollerOf(root);
    const stage = root.querySelector<HTMLElement>(".s-fs-stage")!;
    const run = Math.max(1, root.offsetHeight - stage.offsetHeight);
    const r = root.getBoundingClientRect();
    const top = sc ? sc.getBoundingClientRect().top : 0;
    (sc ?? window).scrollBy({ top: r.top - top + (run * (k + 0.35)) / n, behavior: "smooth" });
  };
  const skip = () => {
    const root = ref.current;
    if (!root) return;
    const sc = scrollerOf(root);
    const r = root.getBoundingClientRect();
    const top = sc ? sc.getBoundingClientRect().top : 0;
    (sc ?? window).scrollBy({ top: r.bottom - top - 1, behavior: "smooth" });
  };

  return (
    <section ref={ref} id="top" aria-label={brand} className={`s-fs${scroll ? " is-scroll" : ""}${dark ? " is-light" : ""}`}
      style={{ "--fs-n": n, "--fs-bg": color } as CSSProperties}>
      <style>{FS_CSS}</style>
      <div className="s-fs-stage">
        <div className="s-fs-giants" aria-hidden>
          {items.map((it, k) => (
            <p key={k} className={`s-display s-fs-giant${k === idx ? " is-on" : k < idx ? " is-before" : ""}`}>
              {it.name.split("").map((ch, j) => <span key={j} style={{ transitionDelay: `${j * 28}ms` }}>{ch === " " ? " " : ch}</span>)}
            </p>
          ))}
        </div>
        <div className="s-fs-plates">
          {items.map((it, k) => (
            <div key={k} className={`s-fs-plate${k === idx ? " is-on" : k < idx ? " is-before" : ""}`} aria-hidden={k !== idx}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.photo} alt={it.name} loading={k < 2 ? "eager" : "lazy"} />
            </div>
          ))}
        </div>
        <div className="s-fs-info">
          {items.map((it, k) => (
            <div key={k} className={`s-fs-card${k === idx ? " is-on" : ""}`} aria-hidden={k !== idx}>
              <p className="s-fs-num">{String(k + 1).padStart(2, "0")}<small> / {String(n).padStart(2, "0")}</small></p>
              <h2 className="s-display">{it.name}</h2>
              {it.text && <p className="s-fs-text">{it.text}</p>}
              {it.price && <p className="s-fs-price">{it.price}</p>}
              {cta && k === idx && <a href={cta.href} className="s-btn s-fs-btn">{cta.label}</a>}
            </div>
          ))}
        </div>
        <ol className="s-fs-dots">
          {items.map((it, k) => (
            <li key={k}><button type="button" aria-label={it.name} aria-current={k === idx} onClick={() => go(k)} /></li>
          ))}
        </ol>
        <button type="button" className="s-fs-skip" onClick={skip}>{labels.skip} <i aria-hidden>»</i></button>
      </div>
    </section>
  );
}

const FS_CSS = `
.site .s-fs{position:relative;--fs-h:var(--fs-vh,100svh);--fs-ink:#fff;color:var(--fs-ink);background:var(--fs-bg);transition:background-color .9s cubic-bezier(.4,0,.2,1)}
.site .s-fs.is-light{--fs-ink:#2a160c}
.site .s-fs.is-scroll{height:calc(var(--fs-h) * (var(--fs-n) * .9 + .6))}
.site .s-fs-stage{position:relative;height:calc(var(--fs-h) - var(--fs-hdr,0px));min-height:520px;overflow:hidden;isolation:isolate;
  background:radial-gradient(120% 80% at 50% 60%,rgba(255,255,255,.16),rgba(0,0,0,.18) 70%)}
.site .s-fs.is-scroll .s-fs-stage{position:sticky;top:var(--fs-hdr,0px)}
/* Grand nom derrière le produit : les lettres montent une par une. */
.site .s-fs-giants{position:absolute;inset:0;pointer-events:none}
.site .s-fs-giant{position:absolute;left:0;right:0;top:calc(var(--fs-top,0px) + 3%);margin:0;text-align:center;white-space:nowrap;text-transform:uppercase;line-height:.85;letter-spacing:-.02em;
  font-size:clamp(64px,17vw,250px);color:var(--fs-ink);opacity:.95;text-shadow:0 18px 50px rgba(0,0,0,.22)}
.site .s-fs-giant span{display:inline-block;transform:translateY(110%) rotate(6deg);opacity:0;transition:transform .7s cubic-bezier(.2,.8,.2,1),opacity .5s}
.site .s-fs-giant.is-on span{transform:none;opacity:1}
.site .s-fs-giant.is-before span{transform:translateY(-90%) rotate(-4deg);opacity:0;transition-delay:0s!important}
/* Le produit au centre : il arrive en tournant, repart vers le haut. */
.site .s-fs-plates{position:absolute;left:50%;top:calc(var(--fs-top,0px) / 2 + 44%);width:min(66vw,36vh,560px);aspect-ratio:1;translate:-50% -50%}
.site .s-fs-plate{position:absolute;inset:0;border-radius:50%;overflow:hidden;opacity:0;transform:translateY(55%) rotate(-140deg) scale(.6);
  transition:transform 1s cubic-bezier(.2,.8,.2,1),opacity .6s;box-shadow:0 50px 90px -20px rgba(0,0,0,.5),0 0 0 10px rgba(255,255,255,.08)}
.site .s-fs-plate.is-on{opacity:1;transform:none}
.site .s-fs-plate.is-before{opacity:0;transform:translateY(-60%) rotate(120deg) scale(.7)}
.site .s-fs-plate img{width:100%;height:100%;object-fit:cover;display:block}
/* Texte du produit. */
.site .s-fs-info{position:absolute;left:var(--pad);right:var(--pad);bottom:calc(96px + 3svh);text-align:center}
.site .s-fs-card{position:absolute;left:0;right:0;bottom:0;opacity:0;transform:translateY(18px);transition:opacity .5s,transform .6s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.site .s-fs-card.is-on{opacity:1;transform:none;pointer-events:auto;transition-delay:.25s}
.site .s-fs-num{margin:0 0 6px;font-size:12px;letter-spacing:.3em;font-variant-numeric:tabular-nums}
.site .s-fs-num small{opacity:.6;font-size:inherit}
.site .s-fs-card h2{margin:0;font-size:clamp(26px,6.5vw,44px);line-height:1}
@media (max-width:899px){.site .s-fs-card .s-fs-btn{display:none}}
.site .s-fs-text{margin:8px auto 0;max-width:36ch;font-size:14px;line-height:1.45;opacity:.88}
.site .s-fs-price{margin:8px 0 0;font-size:18px;font-weight:600}
.site .s-fs-btn{margin-top:14px}
.site .s-fs-dots{position:absolute;left:0;right:0;bottom:calc(80px + 1svh);display:flex;justify-content:center;gap:8px;margin:0;padding:0;list-style:none}
.site .s-fs-dots button{width:22px;height:4px;padding:0;border:0;border-radius:4px;background:currentColor;opacity:.3;cursor:pointer;transition:opacity .3s,width .3s}
.site .s-fs-dots button[aria-current="true"]{opacity:1;width:38px}
.site .s-fs:not(.is-scroll) .s-fs-skip{display:none}
.site .s-fs-skip{position:absolute;right:var(--pad);top:22px;z-index:4;padding:8px 14px;border-radius:99px;cursor:pointer;font:600 10px/1 inherit;font-family:inherit;letter-spacing:.14em;text-transform:uppercase;
  color:inherit;background:rgba(0,0,0,.14);border:1px solid currentColor;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.site .s-fs-skip i{font-style:normal}
/* Ordinateur : texte à gauche, produit au centre, nom géant derrière. */
@media (min-width:900px){
  .site .s-fs-giant{top:30%;translate:0 -50%;font-size:clamp(120px,16vw,280px)}
  .site .s-fs-plates{top:60%;width:min(36vw,58vh,600px)}
  .site .s-fs-info{left:var(--pad);right:auto;width:min(26vw,360px);bottom:auto;top:auto;text-align:left;bottom:14%}
  .site .s-fs-card h2{font-size:clamp(30px,3vw,48px)}
  .site .s-fs-text{margin-left:0}
  .site .s-fs-dots{left:auto;right:var(--pad);bottom:auto;top:50%;translate:0 -50%;flex-direction:column;gap:10px}
  .site .s-fs-dots button{width:4px;height:22px}
  .site .s-fs-dots button[aria-current="true"]{width:4px;height:38px}
}
@media (prefers-reduced-motion:reduce){.site .s-fs *{transition:none!important}}
`;
