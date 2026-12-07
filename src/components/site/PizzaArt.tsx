"use client";

import { useId, type ReactElement } from "react";
import { TOPPING_INFO, type PizzaBase, type PizzaTopping } from "@/lib/site/pizza";

/* Dessins de la pizza et des ingrédients (SVG pur : aucune image, aucun coût IA).
   Tout est tiré d'un hasard « fixe » : la même pizza se dessine toujours pareil. */

const r2 = (v: number) => Math.round(v * 100) / 100;

function seedOf(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rngOf(s: string) {
  let a = seedOf(s);
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Contour irrégulier et doux (fromage fondu, sauce, morceaux). */
function blob(rng: () => number, rx: number, ry: number, n = 9, wobble = 0.22) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 - wobble / 2 + rng() * wobble;
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
  });
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const f = (v: number) => v.toFixed(1);
  let d = `M${mid(pts[n - 1], pts[0]).map(f).join(",")}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += ` Q${f(pts[i][0])},${f(pts[i][1])} ${f(m[0])},${f(m[1])}`;
  }
  return `${d}Z`;
}

/** Un morceau d'ingrédient, centré sur 0,0 (taille pensée pour une pizza de 400). */
export function Piece({ id, seed }: { id: PizzaTopping; seed: string }): ReactElement {
  const rng = rngOf(seed);
  switch (id) {
    case "mozzarella": return (
      <g><path d={blob(rng, 19, 16, 10, 0.35)} fill="#fbf6e9" /><path d={blob(rng, 11, 8, 7)} fill="#fff" opacity=".9" transform="translate(-3,-3)" />
        <ellipse cx={4} cy={5} rx={5} ry={3} fill="#e6bf7c" opacity=".45" /></g>);
    case "chevre": return (
      <g><circle r={17} fill="#efe9db" /><circle r={13.5} fill="#fbf9f2" /><ellipse cx={3} cy={2} rx={6} ry={4} fill="#e2b066" opacity=".55" /><circle cx={-5} cy={-5} r={3} fill="#fff" /></g>);
    case "gorgonzola": return (
      <g><path d={blob(rng, 8, 7, 7, 0.4)} fill="#f2ead0" /><path d="M-4,-2 q2,2 5,1 M-1,3 q2,-1 4,1" stroke="#6f8fae" strokeWidth={1.3} fill="none" /></g>);
    case "parmesan": return (
      <path d="M-11,-3 L12,-6 L10,2 L-9,6Z" fill="#f3e0a0" stroke="#d6b763" strokeWidth={0.8} opacity=".96" />);
    case "jambon": return (
      <g><path d={blob(rng, 21, 14, 9, 0.25)} fill="#e89b9b" stroke="#f7d5cd" strokeWidth={2.5} /><path d="M-10,-3 q8,-4 16,2" stroke="#f4bcb8" strokeWidth={2} fill="none" opacity=".8" /></g>);
    case "chorizo": return (
      <g><circle r={13} fill="#b8341f" /><circle r={13} fill="none" stroke="#7f1f12" strokeWidth={2.2} />
        <circle cx={-4} cy={-3} r={1.8} fill="#eaa57e" /><circle cx={5} cy={2} r={1.5} fill="#eaa57e" /><circle cx={-1} cy={6} r={1.4} fill="#eaa57e" /><circle cx={4} cy={-6} r={1.2} fill="#eaa57e" />
        <path d="M-8,-7 q4,-3 9,-3" stroke="#e8604a" strokeWidth={1.5} fill="none" opacity=".7" /></g>);
    case "lardons": return (
      <g><rect x={-7} y={-4} width={14} height={8} rx={2.5} fill="#c86e5a" /><rect x={-7} y={-4} width={14} height={3} rx={1.5} fill="#f2cdb6" /></g>);
    case "boeuf": return (
      <g><path d={blob(rng, 6, 5, 7, 0.5)} fill="#6b3820" /><circle cx={-1.5} cy={-1.5} r={1.6} fill="#94573a" /></g>);
    case "poulet": return (
      <g><path d={blob(rng, 15, 10, 8, 0.3)} fill="#e7c38c" /><path d="M-9,-4 L7,4 M-5,-8 L10,0" stroke="#8b5a2b" strokeWidth={2.2} strokeLinecap="round" opacity=".75" /></g>);
    case "anchois": return (
      <g><path d="M-19,0 C-10,-5 10,-5 19,0 C10,5 -10,5 -19,0Z" fill="#7a5848" /><path d="M-15,0 L15,0" stroke="#d6c7b8" strokeWidth={1.1} /><path d="M-15,-1.5 C-6,-3.5 6,-3.5 15,-1.5" stroke="#a7826e" strokeWidth={0.8} fill="none" /></g>);
    case "thon": return (
      <g><path d={blob(rng, 9, 7, 8, 0.45)} fill="#d8b49e" /><path d="M-5,-2 l7,3 M-3,3 l6,1" stroke="#b28a73" strokeWidth={1.2} /></g>);
    case "saumon": return (
      <g><path d="M-16,-6 C-6,-12 6,0 16,-6 L14,6 C4,12 -6,0 -16,6Z" fill="#f2875a" /><path d="M-12,-3 C-4,-7 4,1 12,-3 M-12,2 C-4,-2 4,6 12,2" stroke="#ffd2bd" strokeWidth={1.4} fill="none" /></g>);
    case "champignons": return (
      <g><path d="M-15,3 C-15,-14 15,-14 15,3 C11,5 8,4 6,4 L6,11 C6,15 -6,15 -6,11 L-6,4 C-8,4 -11,5 -15,3Z" fill="#ead8b8" stroke="#9c7650" strokeWidth={1.6} />
        <path d="M-9,2 Q-6,-6 -1,-9 M0,2 L0,-9 M9,2 Q6,-6 1,-9" stroke="#c4a37c" strokeWidth={0.9} fill="none" /></g>);
    case "olives": return (
      <g><circle r={6.5} fill="none" stroke="#211c1c" strokeWidth={5} /><path d="M-6,-3 a7,7 0 0 1 5,-5" stroke="#6a5f5f" strokeWidth={1.4} fill="none" /></g>);
    case "olives-vertes": return (
      <g><circle r={6.5} fill="#9aa24a" stroke="#6b7428" strokeWidth={4} /><circle r={2.8} fill="#c8372a" /><path d="M-6,-3 a7,7 0 0 1 5,-5" stroke="#c4cc7a" strokeWidth={1.4} fill="none" /></g>);
    case "poivrons": return (
      <g><path d="M-15,5 Q0,-13 15,5" stroke="#2f8a3a" strokeWidth={5.5} strokeLinecap="round" fill="none" /><path d="M-11,2 Q0,-9 11,2" stroke="#7cc77a" strokeWidth={1.4} strokeLinecap="round" fill="none" /></g>);
    case "poivrons-rouges": return (
      <g><path d="M-15,5 Q0,-13 15,5" stroke="#d3322a" strokeWidth={5.5} strokeLinecap="round" fill="none" /><path d="M-11,2 Q0,-9 11,2" stroke="#ff8b74" strokeWidth={1.4} strokeLinecap="round" fill="none" /></g>);
    case "oignons": return (
      <g fill="none" strokeLinecap="round"><path d="M-14,6 A15,15 0 0 1 14,6" stroke="#93407f" strokeWidth={3} /><path d="M-9,7 A10,10 0 0 1 9,7" stroke="#c98bbd" strokeWidth={2.2} /></g>);
    case "tomates-cerises": return (
      <g><circle r={10.5} fill="#d42f27" /><circle r={7.5} fill="#ef5b43" /><circle r={2.6} fill="#f7a58b" />
        <ellipse cx={-4} cy={-2} rx={1.4} ry={2.2} fill="#f8d56d" /><ellipse cx={4} cy={-2} rx={1.4} ry={2.2} fill="#f8d56d" /><ellipse cx={0} cy={4.5} rx={2.2} ry={1.4} fill="#f8d56d" /></g>);
    case "artichauts": return (
      <g><path d="M0,-14 C11,-10 13,6 0,14 C-13,6 -11,-10 0,-14Z" fill="#a3ad62" /><path d="M0,-10 L0,11 M0,-4 L-7,-8 M0,-4 L7,-8 M0,3 L-8,-1 M0,3 L8,-1" stroke="#6e7738" strokeWidth={1.3} fill="none" /></g>);
    case "ananas": return (
      <g><path d="M-9,-10 L9,-10 L5,10 L-5,10Z" fill="#f4cb4f" stroke="#d6a520" strokeWidth={1.2} strokeLinejoin="round" /><path d="M-5,-6 L5,-6 M-3,0 L3,0" stroke="#e2ae2c" strokeWidth={1.1} /></g>);
    case "piment": return (
      <g><circle r={5} fill="none" stroke="#c4261b" strokeWidth={3.2} /><circle cx={-1} cy={0} r={1} fill="#f6d47a" /><circle cx={1.5} cy={1} r={0.9} fill="#f6d47a" /></g>);
    case "roquette": return (
      <g><path d="M0,-16 L4,-11 L2,-9 L7,-5 L3,-3 L7,2 L2,3 L5,8 L0,16 L-5,8 L-2,3 L-7,2 L-3,-3 L-7,-5 L-2,-9 L-4,-11Z" fill="#3c7a2e" /><path d="M0,-13 L0,14" stroke="#6aa34f" strokeWidth={1.1} /></g>);
    case "basilic": return (
      <g><path d="M0,-16 C12,-8 11,9 0,16 C-11,9 -12,-8 0,-16Z" fill="#2f7d33" /><path d="M0,-16 C12,-8 11,9 0,16Z" fill="#43a148" opacity=".6" /><path d="M0,-13 L0,13 M0,-4 l5,-4 M0,3 l-5,-4 M0,7 l5,-3" stroke="#1e5a22" strokeWidth={1} fill="none" /></g>);
    case "oeuf": return (
      <g><path d={blob(rng, 44, 40, 11, 0.28)} fill="#fffcf3" /><circle r={17} fill="#f2a01c" /><circle r={17} fill="none" stroke="#d98a10" strokeWidth={1.5} /><ellipse cx={-5} cy={-6} rx={6} ry={4} fill="#ffd56e" /></g>);
  }
}

/** Où se posent les morceaux : répartis comme les graines d'un tournesol, un peu de hasard en plus. */
export function placements(id: PizzaTopping, radius = 128) {
  const rng = rngOf(`pz-${id}`);
  const n = TOPPING_INFO[id].pieces;
  if (id === "oeuf") return [{ x: 200, y: 200, r: 0 }];
  const turn = rng() * Math.PI * 2;
  return Array.from({ length: n }, (_, j) => {
    const t = Math.min(0.98, (j + 0.5 + (rng() - 0.5) * 0.6) / n);
    const rr = radius * Math.sqrt(t);
    const a = turn + j * 2.39996 + (rng() - 0.5) * 0.5;
    return { x: 200 + Math.cos(a) * rr, y: 200 + Math.sin(a) * rr, r: rng() * 360 };
  });
}

const SAUCE: Record<PizzaBase, [string, string, string]> = {
  tomate: ["#dd3d2c", "#b3241b", "#8f1a14"],
  creme: ["#fbf3e1", "#efe2c4", "#dcc79c"],
  barbecue: ["#8a3420", "#6a2314", "#4b170c"],
  pesto: ["#6f9c35", "#4f7d26", "#3a5e1b"],
};

/** La pizza entière. `leaving` : ingrédients qui s'envolent (retirés), `fresh` : ceux qui viennent d'être posés. */
export function PizzaArt({ base, toppings, className, animate = false, leaving = [], fresh = [] }: {
  base: PizzaBase; toppings: PizzaTopping[]; className?: string; animate?: boolean; leaving?: PizzaTopping[]; fresh?: PizzaTopping[];
}) {
  const uid = useId().replace(/:/g, "");
  const rng = rngOf("pz-croute");
  const blisters = Array.from({ length: 34 }, () => {
    const a = rng() * Math.PI * 2, r = 158 + rng() * 16;
    return { x: r2(200 + Math.cos(a) * r), y: r2(200 + Math.sin(a) * r), rx: r2(3 + rng() * 7), ry: r2(2 + rng() * 4), o: r2(0.25 + rng() * 0.4), rot: r2((a * 180) / Math.PI) };
  });
  const sauceRng = rngOf(`pz-sauce-${base}`);
  const sauce = blob(sauceRng, 150, 150, 44, 0.06);
  const specks = Array.from({ length: 40 }, () => {
    const a = sauceRng() * Math.PI * 2, r = Math.sqrt(sauceRng()) * 138;
    return { x: r2(200 + Math.cos(a) * r), y: r2(200 + Math.sin(a) * r), s: r2(1 + sauceRng() * 2.4), l: sauceRng() > 0.5 };
  });
  const s = SAUCE[base];
  // Fromages d'abord, herbes à la fin (comme un pizzaïolo).
  const order: Record<string, number> = { fromage: 0, viande: 1, poisson: 1, legume: 2, herbe: 3 };
  const all = [...toppings, ...leaving.filter((l) => !toppings.includes(l))]
    .sort((a, b) => (a === "oeuf" ? 1 : b === "oeuf" ? -1 : order[TOPPING_INFO[a].kind] - order[TOPPING_INFO[b].kind]));
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${uid}c`} cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="#f5d9a2" /><stop offset="76%" stopColor="#ecbd77" /><stop offset="88%" stopColor="#d18d46" /><stop offset="97%" stopColor="#a8622b" /><stop offset="100%" stopColor="#8a4d20" />
        </radialGradient>
        <radialGradient id={`${uid}s`} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor={s[0]} /><stop offset="75%" stopColor={s[1]} /><stop offset="100%" stopColor={s[2]} />
        </radialGradient>
        <radialGradient id={`${uid}l`} cx="38%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".22" /><stop offset="55%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={204} cy={212} rx={182} ry={180} fill="rgba(40,20,5,.35)" style={{ filter: "blur(6px)" }} />
      <circle cx={200} cy={200} r={180} fill={`url(#${uid}c)`} />
      {blisters.map((b, i) => <ellipse key={i} cx={b.x} cy={b.y} rx={b.rx} ry={b.ry} fill="#5e2c0d" opacity={b.o} transform={`rotate(${b.rot} ${b.x} ${b.y})`} />)}
      <g key={base} className={animate ? "pz-sauce" : undefined}>
        <path d={sauce} transform="translate(200 200)" fill={`url(#${uid}s)`} />
        {specks.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.s} fill={p.l ? "#fff" : "#000"} opacity={p.l ? 0.12 : 0.1} />)}
      </g>
      {all.map((id) => {
        const out = leaving.includes(id) && !toppings.includes(id);
        const isNew = animate && fresh.includes(id);
        return (
          <g key={id}>
            {placements(id).map((p, j) => (
              <g key={j} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.r.toFixed(0)})`}>
                <g className={out ? "pz-out" : isNew ? "pz-in" : undefined} style={isNew || out ? { animationDelay: `${out ? j * 12 : j * 45}ms` } : undefined}>
                  <Piece id={id} seed={`${id}-${j}`} />
                </g>
              </g>
            ))}
          </g>
        );
      })}
      <circle cx={200} cy={200} r={180} fill={`url(#${uid}l)`} pointerEvents="none" />
    </svg>
  );
}

/** Quelques morceaux dans un petit bol (le choix des ingrédients). */
export function PieceBowl({ id }: { id: PizzaTopping }) {
  const spots = id === "oeuf" ? [{ x: 50, y: 50, r: 0 }] : [{ x: 36, y: 40, r: 20 }, { x: 62, y: 38, r: 140 }, { x: 48, y: 63, r: 260 }, { x: 66, y: 62, r: 80 }];
  const scale = id === "oeuf" ? 0.72 : TOPPING_INFO[id].kind === "fromage" || id === "jambon" || id === "poulet" || id === "saumon" ? 1.25 : 1.5;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      {spots.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${scale})`}><Piece id={id} seed={`bol-${id}-${i}`} /></g>
      ))}
    </svg>
  );
}

/** Un peu de sauce dans un bol (le choix de la base). */
export function SauceBowl({ base }: { base: PizzaBase }) {
  const s = SAUCE[base];
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <path d={blob(rngOf(`bol-${base}`), 34, 34, 14, 0.12)} transform="translate(50 50)" fill={s[1]} />
      <path d={blob(rngOf(`bol2-${base}`), 22, 18, 10, 0.2)} transform="translate(44 44)" fill={s[0]} opacity=".9" />
      <ellipse cx={38} cy={36} rx={8} ry={4} fill="#fff" opacity=".25" />
    </svg>
  );
}
