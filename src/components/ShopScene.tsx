"use client";

import { useEffect, useRef } from "react";

/* Scène d'accueil : la vitrine d'une boulangerie fictive, la nuit. En faisant défiler, le rideau se lève, puis la vitrine
   devient le site. Tout est dessiné ici (CSS et SVG) : ni photo, ni vidéo, ni bibliothèque 3D, pour rester léger sur téléphone.
   Chaque élément a des étapes [avancement, x, y, largeur, hauteur, opacité] dans un plan de 600 × 720. */

type Step = [p: number, x: number, y: number, w: number, h: number, o: number];

const MOVES: Record<string, Step[]> = {
  frame: [[0, 90, 262, 420, 350, 1], [0.36, 90, 262, 420, 350, 1], [0.66, 140, 30, 320, 650, 1]],
  page: [[0, 90, 262, 420, 350, 0], [0.4, 90, 262, 420, 350, 0], [0.66, 140, 30, 320, 650, 1]],
  awning: [[0, 62, 214, 476, 74, 1], [0.36, 62, 214, 476, 74, 1], [0.66, 140, 30, 320, 34, 1]],
  signLight: [[0, 100, 146, 400, 52, 1], [0.36, 100, 146, 400, 52, 1], [0.54, 130, 100, 340, 48, 0]],
  signDark: [[0, 100, 146, 400, 52, 0], [0.44, 118, 118, 370, 50, 0], [0.62, 140, 88, 320, 44, 1]],
  baguette: [[0, 122, 322, 110, 110, 1], [0.38, 122, 322, 110, 110, 1], [0.66, 160, 182, 84, 84, 1]],
  pain: [[0, 246, 322, 110, 110, 1], [0.4, 246, 322, 110, 110, 1], [0.7, 160, 286, 84, 84, 1]],
  croissant: [[0, 370, 322, 110, 110, 1], [0.42, 370, 322, 110, 110, 1], [0.74, 160, 390, 84, 84, 1]],
  row1: [[0, 300, 182, 180, 84, 0], [0.58, 300, 182, 180, 84, 0], [0.7, 260, 182, 180, 84, 1]],
  row2: [[0, 300, 286, 180, 84, 0], [0.63, 300, 286, 180, 84, 0], [0.75, 260, 286, 180, 84, 1]],
  row3: [[0, 300, 390, 180, 84, 0], [0.68, 300, 390, 180, 84, 0], [0.8, 260, 390, 180, 84, 1]],
  hours: [[0, 160, 520, 280, 50, 0], [0.72, 160, 520, 280, 50, 0], [0.82, 160, 500, 280, 50, 1]],
  order: [[0, 160, 640, 280, 60, 0], [0.74, 160, 640, 280, 60, 0], [0.85, 160, 594, 280, 60, 1]],
  open: [[0, 390, 490, 92, 40, 1], [0.4, 390, 490, 92, 40, 1], [0.7, 350, 52, 150, 48, 0]],
  online: [[0, 390, 490, 92, 40, 0], [0.84, 380, 40, 136, 48, 0], [0.92, 378, 8, 136, 48, 1]],
};

const LINES = [
  { from: 0, t: "Le soir, votre vitrine s'éteint." },
  { from: 0.3, t: "SiteClic la transforme en site." },
  { from: 0.82, t: "Et vos clients vous trouvent à toute heure." },
];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const part = (p: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))));

function at(steps: Step[], p: number): Step {
  let i = 0;
  while (i < steps.length - 2 && p > steps[i + 1][0]) i++;
  const [a, b] = [steps[i], steps[i + 1]];
  const t = part(p, a[0], b[0]);
  return a.map((v, k) => v + (b[k] - v) * t) as Step;
}
const place = (steps: Step[], p: number) => {
  const [, x, y, w, h, o] = at(steps, p);
  return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px`, opacity: o.toFixed(3) };
};

export function ShopScene() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const movers = [...el.querySelectorAll<HTMLElement>("[data-m]")];
    const lines = [...el.querySelectorAll<HTMLElement>("[data-line]")];
    const stage = el.querySelector<HTMLElement>(".shop-stage")!;
    const view = el.querySelector<HTMLElement>(".shop-view")!;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const run = box.height - view.offsetHeight;
      const top = parseFloat(getComputedStyle(view).top) || 0;
      const p = still.matches || run <= 0 ? 1 : Math.min(1, Math.max(0, (top - box.top) / run));
      stage.style.setProperty("--s", String(Math.min(view.clientWidth / 440, (view.clientHeight - 118) / 720)));
      el.style.setProperty("--lift", part(p, 0.04, 0.3).toFixed(3));
      el.style.setProperty("--street", (1 - part(p, 0.38, 0.62)).toFixed(3));
      el.style.setProperty("--zoom", (1 + part(p, 0.3, 0.66) * 0.7).toFixed(3));
      el.style.setProperty("--round", `${(6 + part(p, 0.36, 0.66) * 30).toFixed(1)}px`);
      for (const m of movers) Object.assign(m.style, place(MOVES[m.dataset.m!], p));
      const now = LINES.reduce((n, l, i) => (p >= l.from ? i : n), 0);
      lines.forEach((l, i) => l.classList.toggle("is-on", i === now));
    };
    const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };

    draw();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    still.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      still.removeEventListener("change", ask);
    };
  }, []);

  const m = (name: string) => ({ "data-m": name, style: place(MOVES[name], 0) });

  return (
    <section ref={root} className="shop" aria-label="La vitrine d'une boulangerie devient son site internet">
      <div className="shop-view">
        <div className="shop-stage" aria-hidden="true">
          <div className="shop-street">
            <div className="shop-upstairs"><i /><i /><i /></div>
            <div className="shop-front" />
            <div className="shop-door"><i /></div>
            <div className="shop-door shop-door-left"><i /></div>
            <div className="shop-ground" />
            <div className="shop-glow" />
          </div>

          <div {...m("frame")} className="shop-m shop-window"><span /><span /></div>
          <div {...m("page")} className="shop-m shop-page" />
          <div {...m("baguette")} className="shop-m"><Baguettes /></div>
          <div {...m("pain")} className="shop-m"><Pain /></div>
          <div {...m("croissant")} className="shop-m"><Croissant /></div>
          <div {...m("open")} className="shop-m shop-open">Ouvert</div>
          <div className="shop-shutter"><div /></div>
          <div {...m("awning")} className="shop-m shop-awning" />
          <div {...m("signLight")} className="shop-m shop-sign font-display">Maison Avelline</div>
          <div {...m("signDark")} className="shop-m shop-sign shop-sign-dark font-display">Maison Avelline</div>

          <div {...m("row1")} className="shop-m shop-row"><b>Baguette de tradition</b><span>1,20 €</span></div>
          <div {...m("row2")} className="shop-m shop-row"><b>Pain au levain</b><span>3,20 €</span></div>
          <div {...m("row3")} className="shop-m shop-row"><b>Croissant au beurre</b><span>1,30 €</span></div>
          <div {...m("hours")} className="shop-m shop-hours">Mardi au samedi, dès 6h</div>
          <div {...m("order")} className="shop-m shop-order">Commander pour demain</div>
          <div {...m("online")} className="shop-m shop-online"><i />En ligne</div>
        </div>
        <div className="shop-lines">
          {LINES.map((l, i) => <p key={l.t} data-line className={`font-display ${i === 0 ? "is-on" : ""}`}>{l.t}</p>)}
        </div>
      </div>
    </section>
  );
}

/* ---------- Les pains, dessinés pour SiteClic ---------- */
function Baguettes() {
  return (
    <svg viewBox="0 0 110 110" width="100%" height="100%">
      {[[-22, "#c9853a"], [0, "#dd9c4a"], [22, "#c07a31"]].map(([dx, c]) => (
        <g key={dx} transform={`translate(${dx} 0) rotate(14 55 55)`}>
          <rect x="45" y="6" width="20" height="98" rx="10" fill={c as string} />
          {[22, 40, 58, 76].map((y) => <path key={y} d={`M49 ${y + 9} L61 ${y}`} stroke="#f6d9a4" strokeWidth="4" strokeLinecap="round" />)}
        </g>
      ))}
    </svg>
  );
}
function Pain() {
  return (
    <svg viewBox="0 0 110 110" width="100%" height="100%">
      <ellipse cx="55" cy="66" rx="48" ry="33" fill="#a9642a" />
      <ellipse cx="55" cy="61" rx="46" ry="30" fill="#c98341" />
      <path d="M28 66 C38 44 72 44 82 66" fill="none" stroke="#f4dcb1" strokeWidth="6" strokeLinecap="round" />
      <path d="M40 76 C47 63 63 63 70 76" fill="none" stroke="#f4dcb1" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
function Croissant() {
  return (
    <svg viewBox="0 0 110 110" width="100%" height="100%">
      <path d="M8 78 C6 40 34 24 55 24 C76 24 104 40 102 78 C101 88 90 88 86 78 C80 62 68 56 55 56 C42 56 30 62 24 78 C20 88 9 88 8 78 Z" fill="#d18b3c" />
      <path d="M41 27 L45 57 M69 27 L65 57 M20 45 L32 65 M90 45 L78 65" stroke="#9d5d20" strokeWidth="4" strokeLinecap="round" />
      <path d="M50 32 C56 30 60 31 63 33" stroke="#f3cd8e" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}
