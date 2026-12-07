"use client";

import { useId, type ReactElement } from "react";
import { TOPPING_INFO, type PizzaBase, type PizzaTopping } from "@/lib/site/pizza";

/* Dessins de la pizza et des ingrédients (SVG pur : aucune image, aucun coût IA).
   Textures (pâte, sauce, fromage fondu) faites par des filtres SVG ; ombres portées sous chaque ingrédient.
   Tout est tiré d'un hasard « fixe » : la même pizza se dessine toujours pareil (serveur et téléphone). */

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

/** Spirale de la louche : la sauce s'étale en tournant depuis le centre. */
const LADLE = (() => {
  const turns = 5.2, steps = 220;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = t * turns * Math.PI * 2, r = 2 + t * 160;
    d += `${i ? "L" : "M"}${(200 + Math.cos(a) * r).toFixed(1)},${(200 + Math.sin(a) * r).toFixed(1)}`;
  }
  return d;
})();

/** Dégradés partagés par les ingrédients (préfixés : plusieurs dessins peuvent cohabiter sur la page). */
function PieceDefs({ u }: { u: string }) {
  return (
    <>
      <radialGradient id={`${u}pep`} cx="42%" cy="38%" r="62%"><stop offset="0%" stopColor="#d8553a" /><stop offset="55%" stopColor="#b8341f" /><stop offset="88%" stopColor="#8a1d10" /><stop offset="100%" stopColor="#5e1309" /></radialGradient>
      <radialGradient id={`${u}moz`} cx="40%" cy="35%" r="70%"><stop offset="0%" stopColor="#ffffff" /><stop offset="60%" stopColor="#fbf4e2" /><stop offset="100%" stopColor="#efdcb2" /></radialGradient>
      <radialGradient id={`${u}gold`} cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#d9a24c" stopOpacity=".75" /><stop offset="100%" stopColor="#d9a24c" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${u}cap`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d9bf98" /><stop offset="100%" stopColor="#f3e6cf" /></linearGradient>
      <linearGradient id={`${u}leaf`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#4fae4f" /><stop offset="55%" stopColor="#2e7d32" /><stop offset="100%" stopColor="#1d5a20" /></linearGradient>
      <linearGradient id={`${u}ham`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f2b0aa" /><stop offset="100%" stopColor="#d98583" /></linearGradient>
      <radialGradient id={`${u}tom`} cx="45%" cy="40%" r="60%"><stop offset="0%" stopColor="#ff7a5c" /><stop offset="70%" stopColor="#e8432f" /><stop offset="100%" stopColor="#b9251a" /></radialGradient>
      <radialGradient id={`${u}yolk`} cx="40%" cy="35%" r="65%"><stop offset="0%" stopColor="#ffd25c" /><stop offset="60%" stopColor="#f5a31d" /><stop offset="100%" stopColor="#d97f0b" /></radialGradient>
      <linearGradient id={`${u}chk`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f0d3a2" /><stop offset="100%" stopColor="#cf9f62" /></linearGradient>
      <linearGradient id={`${u}sal`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#ff9d6e" /><stop offset="100%" stopColor="#e86f43" /></linearGradient>
      <radialGradient id={`${u}oliv`} cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#4a4040" /><stop offset="100%" stopColor="#141010" /></radialGradient>
    </>
  );
}

/** Un morceau d'ingrédient, centré sur 0,0 (taille pensée pour une pizza de 400). */
export function Piece({ id, seed, u }: { id: PizzaTopping; seed: string; u: string }): ReactElement {
  const rng = rngOf(seed);
  const g = (n: string) => `url(#${u}${n})`;
  switch (id) {
    case "mozzarella": return (
      <g><path d={blob(rng, 21, 18, 11, 0.42)} fill={g("moz")} /><ellipse cx={r2(3 + rng() * 6)} cy={r2(3 + rng() * 6)} rx={7} ry={5} fill={g("gold")} />
        <path d={blob(rng, 8, 5, 7)} fill="#fff" opacity=".85" transform="translate(-6,-6)" /></g>);
    case "chevre": return (
      <g><circle r={17} fill="#e9e1cd" /><circle r={14} fill={g("moz")} /><ellipse cx={4} cy={3} rx={8} ry={6} fill={g("gold")} /><circle cx={-5} cy={-5} r={3} fill="#fff" opacity=".9" />
        <circle r={16.5} fill="none" stroke="#cfc4a8" strokeWidth={1.2} strokeDasharray="1.5 2.5" /></g>);
    case "gorgonzola": return (
      <g><path d={blob(rng, 9, 8, 7, 0.45)} fill="#f3ead0" /><path d="M-5,-2 q2,3 6,1 M-1,3 q2,-1 5,1.5 M-4,4 l1,-2" stroke="#5f80a3" strokeWidth={1.3} fill="none" strokeLinecap="round" />
        <circle cx={-3} cy={-4} r={1.6} fill="#fff" opacity=".8" /></g>);
    case "parmesan": return (
      <g><path d="M-12,-3 L12,-7 L11,1 L-10,6Z" fill="#f6e5a8" /><path d="M-10,-1 L10,-5" stroke="#fff6d0" strokeWidth={1.4} /><path d="M-10,6 L11,1" stroke="#d2b261" strokeWidth={1} /></g>);
    case "jambon": {
      const d = blob(rng, 22, 15, 10, 0.28);
      return (
        <g><path d={d} fill={g("ham")} /><path d={d} fill="none" stroke="#fbe1da" strokeWidth={3} opacity=".9" />
          <path d="M-12,-2 q8,-5 18,1 M-8,5 q7,-3 14,0" stroke="#f9cdc6" strokeWidth={1.6} fill="none" opacity=".8" strokeLinecap="round" /></g>);
    }
    case "chorizo": return (
      <g><circle r={13.5} fill={g("pep")} /><circle r={13.5} fill="none" stroke="#6e170c" strokeWidth={1.6} />
        {Array.from({ length: 5 }, (_, i) => <ellipse key={i} cx={r2((rng() - 0.5) * 16)} cy={r2((rng() - 0.5) * 16)} rx={1.8} ry={1.3} fill="#f0b08c" opacity=".9" />)}
        <path d="M-9,-6 q5,-4 11,-3" stroke="#ff9a7a" strokeWidth={2} fill="none" opacity=".55" strokeLinecap="round" />
        <ellipse cx={-3} cy={-4} rx={4} ry={2} fill="#fff" opacity=".18" /></g>);
    case "lardons": return (
      <g><rect x={-7.5} y={-4.5} width={15} height={9} rx={3} fill="#c4684f" /><rect x={-7.5} y={-4.5} width={15} height={3.4} rx={1.7} fill="#f4d2bb" /><rect x={-6} y={1.5} width={9} height={1.4} rx={0.7} fill="#8f3f2c" opacity=".5" /></g>);
    case "boeuf": return (
      <g><path d={blob(rng, 6.5, 5.5, 8, 0.55)} fill="#5c2e19" /><circle cx={-1.6} cy={-1.8} r={1.8} fill="#8f5536" /><circle cx={2} cy={1.5} r={1} fill="#3c1c0e" /></g>);
    case "poulet": return (
      <g><path d={blob(rng, 16, 11, 9, 0.3)} fill={g("chk")} /><path d="M-10,-4 L8,5 M-5,-9 L11,0" stroke="#6f4218" strokeWidth={2.4} strokeLinecap="round" opacity=".7" />
        <ellipse cx={-4} cy={-3} rx={5} ry={2.4} fill="#fff" opacity=".2" /></g>);
    case "anchois": return (
      <g><path d="M-20,0 C-10,-5.5 10,-5.5 20,0 C10,5.5 -10,5.5 -20,0Z" fill="#6e4b3c" /><path d="M-20,0 C-10,-5.5 10,-5.5 20,0" fill="none" stroke="#b9a39a" strokeWidth={1.5} opacity=".8" />
        <path d="M-16,0.5 L16,0.5" stroke="#e2d5cb" strokeWidth={0.9} /></g>);
    case "thon": return (
      <g><path d={blob(rng, 10, 7.5, 8, 0.45)} fill="#dcb9a3" /><path d="M-6,-2 l8,3 M-4,3 l7,1 M-2,-5 l6,2" stroke="#b08670" strokeWidth={1.2} strokeLinecap="round" /></g>);
    case "saumon": return (
      <g><path d="M-17,-6 C-6,-13 6,0 17,-7 L15,6 C4,13 -6,0 -17,7Z" fill={g("sal")} /><path d="M-13,-3 C-4,-8 4,1 13,-4 M-13,2 C-4,-3 4,6 13,1" stroke="#ffe0d0" strokeWidth={1.5} fill="none" opacity=".9" /></g>);
    case "champignons": return (
      <g><path d="M-16,3 C-16,-15 16,-15 16,3 C11,5 8,4 6,4 L6,11 C6,15.5 -6,15.5 -6,11 L-6,4 C-8,4 -11,5 -16,3Z" fill={g("cap")} />
        <path d="M-16,3 C-16,-15 16,-15 16,3" fill="none" stroke="#8a6440" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M-10,2 Q-7,-6 -2,-9 M0,2 L0,-9.5 M10,2 Q7,-6 2,-9 M-5,2 Q-4,-5 -1,-9 M5,2 Q4,-5 1,-9" stroke="#c9ab84" strokeWidth={0.8} fill="none" /></g>);
    case "olives": return (
      <g><circle r={6.8} fill="none" stroke={g("oliv")} strokeWidth={5.4} /><path d="M-6,-3 a7,7 0 0 1 5,-5" stroke="#8d8080" strokeWidth={1.4} fill="none" strokeLinecap="round" /></g>);
    case "olives-vertes": return (
      <g><circle r={7} fill="#a2a851" /><circle r={7} fill="none" stroke="#6b7428" strokeWidth={1.4} /><circle r={3} fill="#cf3a2b" /><path d="M-5.5,-3 a7,7 0 0 1 5,-5" stroke="#dfe39a" strokeWidth={1.5} fill="none" strokeLinecap="round" /></g>);
    case "poivrons": return (
      <g fill="none" strokeLinecap="round"><path d="M-16,5 Q0,-14 16,5" stroke="#1f6e2a" strokeWidth={6.5} /><path d="M-15,4 Q0,-12 15,4" stroke="#3a9a40" strokeWidth={4} /><path d="M-11,1 Q0,-9 11,1" stroke="#9be39a" strokeWidth={1.2} /></g>);
    case "poivrons-rouges": return (
      <g fill="none" strokeLinecap="round"><path d="M-16,5 Q0,-14 16,5" stroke="#a8201a" strokeWidth={6.5} /><path d="M-15,4 Q0,-12 15,4" stroke="#e23b2e" strokeWidth={4} /><path d="M-11,1 Q0,-9 11,1" stroke="#ffb0a0" strokeWidth={1.2} /></g>);
    case "oignons": return (
      <g fill="none" strokeLinecap="round"><path d="M-15,6 A16,16 0 0 1 15,6" stroke="#7d2f6d" strokeWidth={3.4} /><path d="M-15,6 A16,16 0 0 1 15,6" stroke="#b56aa6" strokeWidth={1.4} /><path d="M-9,7 A10,10 0 0 1 9,7" stroke="#e7c4df" strokeWidth={2.4} opacity=".9" /></g>);
    case "tomates-cerises": return (
      <g><circle r={11} fill="#b9251a" /><circle r={9.6} fill={g("tom")} /><circle r={3} fill="#ffb59c" />
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + 0.5, x = r2(Math.cos(a) * 5.2), y = r2(Math.sin(a) * 5.2);
          return <ellipse key={i} cx={x} cy={y} rx={1.5} ry={2.3} fill="#ffd877" transform={`rotate(${r2((a * 180) / Math.PI + 90)} ${x} ${y})`} />;
        })}
        <ellipse cx={-4} cy={-5} rx={3.5} ry={1.6} fill="#fff" opacity=".35" /></g>);
    case "artichauts": return (
      <g><path d="M0,-15 C12,-10 13,7 0,15 C-13,7 -12,-10 0,-15Z" fill="#a9b067" /><path d="M0,-11 C7,-7 8,5 0,10 C-8,5 -7,-7 0,-11Z" fill="#d3d394" />
        <path d="M0,-10 L0,11 M0,-3 L-8,-8 M0,-3 L8,-8 M0,4 L-9,0 M0,4 L9,0" stroke="#717b36" strokeWidth={1.1} fill="none" /></g>);
    case "ananas": return (
      <g><path d="M-9,-11 L9,-11 L5.5,11 L-5.5,11Z" fill="#f6cf55" stroke="#d9a41f" strokeWidth={1.4} strokeLinejoin="round" /><path d="M-7,-11 L7,-11" stroke="#fbe9a8" strokeWidth={2} /><path d="M-5,-4 L5,-4 M-3.5,3 L3.5,3" stroke="#e5b23b" strokeWidth={1} /></g>);
    case "piment": return (
      <g><circle r={5.4} fill="none" stroke="#b81f15" strokeWidth={3.4} /><circle r={5.4} fill="none" stroke="#ff6b56" strokeWidth={0.8} opacity=".6" /><circle cx={-1} cy={0} r={1.1} fill="#f8dc8a" /><circle cx={1.6} cy={1} r={1} fill="#f8dc8a" /></g>);
    case "roquette": return (
      <g><path d="M0,-17 L4,-12 L2,-10 L8,-6 L3,-3.5 L8,2 L2.5,3 L6,9 L0,17 L-6,9 L-2.5,3 L-8,2 L-3,-3.5 L-8,-6 L-2,-10 L-4,-12Z" fill="#336b27" />
        <path d="M0,-17 L4,-12 L2,-10 L8,-6 L3,-3.5 L8,2 L2.5,3 L6,9 L0,17Z" fill="#4c8a39" opacity=".7" /><path d="M0,-14 L0,15" stroke="#7fb766" strokeWidth={1} /></g>);
    case "basilic": return (
      <g><path d="M0,-17 C13,-9 12,10 0,17 C-12,10 -13,-9 0,-17Z" fill={g("leaf")} /><path d="M0,-17 C13,-9 12,10 0,17Z" fill="#6cc26c" opacity=".25" />
        <path d="M0,-14 L0,14 M0,-5 l6,-4 M0,2 l-6,-4 M0,7 l6,-3 M0,-9 l-4,-3" stroke="#1a4f1d" strokeWidth={0.9} fill="none" strokeLinecap="round" />
        <ellipse cx={-4} cy={-6} rx={3} ry={6} fill="#fff" opacity=".16" transform="rotate(20 -4 -6)" /></g>);
    case "oeuf": {
      const d = blob(rng, 46, 41, 12, 0.3);
      return (
        <g><path d={d} fill="#fffcf3" /><path d={d} fill="none" stroke="#f0dfc0" strokeWidth={2} />
          <circle r={17} fill={g("yolk")} /><ellipse cx={-6} cy={-7} rx={6} ry={3.6} fill="#fff" opacity=".45" /></g>);
    }
  }
}

/** Où se posent les morceaux : répartis comme les graines d'un tournesol, un peu de hasard en plus. */
export function placements(id: PizzaTopping, radius = 126) {
  const rng = rngOf(`pz-${id}`);
  const n = TOPPING_INFO[id].pieces;
  if (id === "oeuf") return [{ x: 200, y: 200, r: 0, d: 0 }];
  const turn = rng() * Math.PI * 2;
  return Array.from({ length: n }, (_, j) => {
    const t = Math.min(0.98, (j + 0.5 + (rng() - 0.5) * 0.6) / n);
    const rr = radius * Math.sqrt(t);
    const a = turn + j * 2.39996 + (rng() - 0.5) * 0.5;
    return { x: r2(200 + Math.cos(a) * rr), y: r2(200 + Math.sin(a) * rr), r: Math.round(rng() * 360), d: Math.round(rng() * 380) };
  });
}

const SAUCE: Record<PizzaBase, [string, string, string]> = {
  tomate: ["#e0442f", "#b8281c", "#8a1912"],
  creme: ["#fffaf0", "#f2e6cb", "#dcc79c"],
  barbecue: ["#8f3a22", "#6a2314", "#45140a"],
  pesto: ["#79a83c", "#517f27", "#36591a"],
};

/** La pizza entière. `leaving` : ingrédients qui s'envolent (retirés), `fresh` : ceux qui viennent d'être posés. */
export function PizzaArt({ base, toppings, className, animate = false, leaving = [], fresh = [], rich = true }: {
  base: PizzaBase; toppings: PizzaTopping[]; className?: string; animate?: boolean; leaving?: PizzaTopping[]; fresh?: PizzaTopping[];
  /** Textures et ombres (désactivées pour les toutes petites vignettes). */
  rich?: boolean;
}) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rng = rngOf("pz-croute");
  const char = Array.from({ length: 48 }, () => {
    const a = rng() * Math.PI * 2, r = 156 + rng() * 21;
    return { x: r2(200 + Math.cos(a) * r), y: r2(200 + Math.sin(a) * r), rx: r2(2.2 + rng() * 6), ry: r2(1.6 + rng() * 3.4), o: r2(0.3 + rng() * 0.45), rot: r2((a * 180) / Math.PI) };
  });
  const flour = Array.from({ length: 30 }, () => {
    const a = rng() * Math.PI * 2, r = 160 + rng() * 22;
    return { x: r2(200 + Math.cos(a) * r), y: r2(200 + Math.sin(a) * r), s: r2(0.6 + rng() * 1.6) };
  });
  const sheenRng = rngOf("pz-huile");
  const sheen = Array.from({ length: 16 }, () => {
    const a = sheenRng() * Math.PI * 2, r = Math.sqrt(sheenRng()) * 130;
    return { x: r2(200 + Math.cos(a) * r), y: r2(200 + Math.sin(a) * r), r: r2(2 + sheenRng() * 4), o: r2(0.12 + sheenRng() * 0.18) };
  });
  const sauce = blob(rngOf(`pz-sauce-${base}`), 150, 150, 46, 0.07);
  const s = SAUCE[base];
  // Fromages d'abord, herbes à la fin (comme un pizzaïolo).
  const order: Record<string, number> = { fromage: 0, viande: 1, poisson: 1, legume: 2, herbe: 3 };
  const all = [...toppings, ...leaving.filter((l) => !toppings.includes(l))]
    .sort((a, b) => (a === "oeuf" ? 1 : b === "oeuf" ? -1 : order[TOPPING_INFO[a].kind] - order[TOPPING_INFO[b].kind]));
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${u}c`} cx="50%" cy="47%" r="51%">
          <stop offset="0%" stopColor="#f7d394" /><stop offset="76%" stopColor="#f3c47a" /><stop offset="84%" stopColor="#eaa95b" /><stop offset="91%" stopColor="#d68b40" /><stop offset="97%" stopColor="#ad6024" /><stop offset="100%" stopColor="#7e4116" />
        </radialGradient>
        <radialGradient id={`${u}s`} cx="44%" cy="38%" r="62%">
          <stop offset="0%" stopColor={s[0]} /><stop offset="72%" stopColor={s[1]} /><stop offset="100%" stopColor={s[2]} />
        </radialGradient>
        <radialGradient id={`${u}l`} cx="34%" cy="26%" r="72%">
          <stop offset="0%" stopColor="#fff6e0" stopOpacity=".26" /><stop offset="45%" stopColor="#fff" stopOpacity="0" /><stop offset="100%" stopColor="#2a1205" stopOpacity=".22" />
        </radialGradient>
        <PieceDefs u={u} />
        {rich && (
          <>
            {/* Relief de la pâte : bruit éclairé par une lumière rasante. */}
            <filter id={`${u}fc`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="4" seed="7" result="n" />
              <feDiffuseLighting in="n" surfaceScale="3.2" lightingColor="#fff" result="l"><feDistantLight azimuth="225" elevation="48" /></feDiffuseLighting>
              <feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1=".48" k2="0" k3=".66" k4="0" result="m" />
              <feComposite in="m" in2="SourceAlpha" operator="in" />
            </filter>
            {/* Sauce : bord organique + grain de la tomate. */}
            <filter id={`${u}fs`} x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="3" result="w" />
              <feDisplacementMap in="SourceGraphic" in2="w" scale="11" xChannelSelector="R" yChannelSelector="G" result="d" />
              <feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="3" seed="11" result="n" />
              <feDiffuseLighting in="n" surfaceScale="1.3" lightingColor="#fff" result="l"><feDistantLight azimuth="225" elevation="62" /></feDiffuseLighting>
              <feComposite in="l" in2="d" operator="arithmetic" k1=".6" k2="0" k3=".5" k4="0" result="m" />
              <feComposite in="m" in2="d" operator="in" />
            </filter>
            {/* Fromage fondu : bords coulants. */}
            <filter id={`${u}fm`} x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="5" result="w" />
              <feDisplacementMap in="SourceGraphic" in2="w" scale="10" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            {/* Ombre portée sous les ingrédients. */}
            <filter id={`${u}sh`} x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="1.4" dy="2.4" stdDeviation="1.5" floodColor="#2a0c02" floodOpacity=".45" />
            </filter>
            <filter id={`${u}blur`}><feGaussianBlur stdDeviation="1.4" /></filter>
            <filter id={`${u}soft`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7" /></filter>
          </>
        )}
        {animate && (
          <mask id={`${u}ladle`} maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400">
            <path key={base} className="pz-ladle" d={LADLE} pathLength={1} fill="none" stroke="#fff" strokeWidth={42} strokeLinecap="round" />
          </mask>
        )}
      </defs>
      <ellipse cx={205} cy={214} rx={183} ry={181} fill="#1c0a02" opacity=".42" filter={rich ? `url(#${u}soft)` : undefined} />
      <g filter={rich ? `url(#${u}fc)` : undefined}>
        <circle cx={200} cy={200} r={181} fill={`url(#${u}c)`} />
      </g>
      {rich && (
        <g filter={`url(#${u}blur)`}>
          <circle cx={200} cy={200} r={166} fill="none" stroke="#fff6e0" strokeWidth={9} opacity=".32" />
          {char.map((b, i) => <ellipse key={i} cx={b.x} cy={b.y} rx={b.rx} ry={b.ry} fill={i % 3 ? "#5a2a0c" : "#2b1004"} opacity={b.o} transform={`rotate(${b.rot} ${b.x} ${b.y})`} />)}
        </g>
      )}
      {!rich && char.map((b, i) => <ellipse key={i} cx={b.x} cy={b.y} rx={b.rx} ry={b.ry} fill="#5a2a0c" opacity={b.o} transform={`rotate(${b.rot} ${b.x} ${b.y})`} />)}
      {flour.map((f, i) => <circle key={i} cx={f.x} cy={f.y} r={f.s} fill="#fffaf0" opacity=".55" />)}
      <g mask={animate ? `url(#${u}ladle)` : undefined}>
        <g filter={rich ? `url(#${u}fs)` : undefined}>
          <path d={sauce} transform="translate(200 200)" fill={`url(#${u}s)`} />
        </g>
        {rich && <circle cx={200} cy={200} r={150} fill="none" stroke="#3a1206" strokeWidth={5} opacity=".25" filter={`url(#${u}blur)`} />}
        {rich && base !== "creme" && sheen.map((o, i) => <ellipse key={i} cx={o.x} cy={o.y} rx={o.r} ry={r2(o.r * 0.6)} fill="#fff4d8" opacity={o.o} filter={`url(#${u}blur)`} />)}
      </g>
      <g filter={rich ? `url(#${u}sh)` : undefined}>
        {all.map((id) => {
          const out = leaving.includes(id) && !toppings.includes(id);
          const isNew = animate && fresh.includes(id);
          const melt = rich && TOPPING_INFO[id].kind === "fromage" && id !== "parmesan";
          return (
            <g key={id} filter={melt ? `url(#${u}fm)` : undefined}>
              {placements(id).map((p, j) => (
                <g key={j} transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}>
                  <g className={out ? "pz-out" : isNew ? (melt ? "pz-in pz-melt" : "pz-in") : undefined} style={isNew || out ? { animationDelay: `${out ? j * 10 : p.d}ms` } : undefined}>
                    <Piece id={id} seed={`${id}-${j}`} u={u} />
                  </g>
                </g>
              ))}
            </g>
          );
        })}
      </g>
      <circle cx={200} cy={200} r={181} fill={`url(#${u}l)`} pointerEvents="none" />
    </svg>
  );
}

/** Un petit tas de l'ingrédient dans un bol (le choix des ingrédients). */
export function PieceBowl({ id }: { id: PizzaTopping }) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const spots = id === "oeuf" ? [{ x: 50, y: 50, r: 0 }]
    : [{ x: 34, y: 42, r: 20 }, { x: 60, y: 34, r: 140 }, { x: 46, y: 62, r: 260 }, { x: 68, y: 58, r: 80 }, { x: 50, y: 46, r: 200 }, { x: 30, y: 62, r: 320 }];
  const big = TOPPING_INFO[id].kind === "fromage" || id === "jambon" || id === "poulet" || id === "saumon";
  const scale = id === "oeuf" ? 0.74 : big ? 1.15 : 1.4;
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs>
        <PieceDefs u={u} />
        <filter id={`${u}sh`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0.8" dy="1.6" stdDeviation="1.1" floodColor="#000" floodOpacity=".55" /></filter>
      </defs>
      <g filter={`url(#${u}sh)`}>
        {spots.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${scale})`}><Piece id={id} seed={`bol-${id}-${i}`} u={u} /></g>
        ))}
      </g>
    </svg>
  );
}

/** Un peu de sauce dans un bol (le choix de la base). */
export function SauceBowl({ base }: { base: PizzaBase }) {
  const s = SAUCE[base];
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 100 100" aria-hidden>
      <defs><radialGradient id={`${u}b`} cx="40%" cy="35%" r="65%"><stop offset="0%" stopColor={s[0]} /><stop offset="75%" stopColor={s[1]} /><stop offset="100%" stopColor={s[2]} /></radialGradient></defs>
      <path d={blob(rngOf(`bol-${base}`), 38, 38, 16, 0.08)} transform="translate(50 50)" fill={`url(#${u}b)`} />
      <path d="M30,40 q8,-10 22,-8" stroke="#fff" strokeWidth={3} fill="none" opacity=".35" strokeLinecap="round" />
      <ellipse cx={58} cy={60} rx={10} ry={6} fill={s[2]} opacity=".35" />
    </svg>
  );
}
