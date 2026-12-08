"use client";

import { useId, type ReactElement } from "react";
import type { ComposeItem, ComposeKind } from "@/lib/site/compose";
import { rngOf } from "./PizzaArt";

/* Dessins de « Compose ton… » (SVG pur : aucune image, aucun coût IA).
   Burger vu de côté (les étages tombent un par un), bol et assiette vus du dessus, gâteau sur son présentoir,
   bouquet de fleuristes, portrait pour la coupe. Hasard « fixe » : le même choix se dessine toujours pareil. */

const r2 = (v: number) => Math.round(v * 100) / 100;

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

export type Phase = "compose" | "closing" | "closed";
type ArtProps = {
  kind: ComposeKind; picks: ComposeItem[]; fresh?: string[]; phase?: Phase; brand?: string; message?: string;
  className?: string; rich?: boolean;
};

/** Le dessin principal, selon le métier. */
export function ComposeArt(p: ArtProps) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const props = { ...p, u, fresh: p.fresh ?? [], phase: p.phase ?? "compose", rich: p.rich ?? true };
  switch (p.kind) {
    case "burger": return <Burger {...props} />;
    case "bowl": return <Vessel {...props} plate={false} />;
    case "plat": return <Vessel {...props} plate />;
    case "gateau": return <Cake {...props} />;
    case "bouquet": return <Bouquet {...props} />;
    case "coupe": return <Hair {...props} />;
  }
}
type P = Required<Pick<ArtProps, "picks" | "fresh" | "phase" | "rich">> & ArtProps & { u: string };

const shadow = (u: string) => (
  <filter id={`${u}sh`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="1.2" dy="2.2" stdDeviation="1.6" floodColor="#1a0a02" floodOpacity=".45" /></filter>
);
const inCls = (fresh: string[], id: string, cls = "cp-in") => (fresh.includes(id) ? cls : undefined);

/* ———————————————————— BURGER (vu de côté) ———————————————————— */

function Bun({ it, top, u, rich }: { it: ComposeItem; top: boolean; u: string; rich: boolean }) {
  const seeds = it.n === 1 ? rngOf(`seeds-${it.id}`) : null;
  const grains = it.n === 2 ? rngOf(`grains-${it.id}`) : null;
  return (
    <g>
      <defs>
        <linearGradient id={`${u}bun${top ? "t" : "b"}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={top ? lighten(it.c, 0.18) : it.c2} /><stop offset="55%" stopColor={it.c} /><stop offset="100%" stopColor={top ? it.c2 : lighten(it.c, 0.25)} />
        </linearGradient>
      </defs>
      {top ? (
        <>
          <path d="M62,64 C62,-6 338,-6 338,64 Q338,78 320,80 L80,80 Q62,78 62,64Z" fill={`url(#${u}bunt)`} filter={rich ? `url(#${u}crumb)` : undefined} />
          <path d="M66,70 Q200,86 334,70 L334,80 L66,80Z" fill={lighten(it.c, 0.35)} opacity=".9" />
          <ellipse cx={150} cy={18} rx={58} ry={9} fill="#fff" opacity=".22" transform="rotate(-8 150 18)" />
          {seeds && Array.from({ length: 26 }, (_, i) => {
            const x = 92 + seeds() * 216, y = 14 + Math.abs(x - 200) / 6 + seeds() * 30;
            return <ellipse key={i} cx={r2(x)} cy={r2(y)} rx={3.6} ry={1.8} fill="#fbf1d6" stroke="#d9c393" strokeWidth={.5} transform={`rotate(${r2(seeds() * 160 - 80)} ${r2(x)} ${r2(y)})`} />;
          })}
          {grains && Array.from({ length: 34 }, (_, i) => {
            const x = 90 + grains() * 220, y = 14 + Math.abs(x - 200) / 6 + grains() * 34;
            return <circle key={i} cx={r2(x)} cy={r2(y)} r={r2(1 + grains() * 1.4)} fill={grains() > .5 ? "#6b4424" : "#e8cfa2"} opacity=".8" />;
          })}
        </>
      ) : (
        <>
          <path d="M66,0 L334,0 Q344,0 342,12 Q334,44 300,48 L100,48 Q66,44 58,12 Q56,0 66,0Z" fill={`url(#${u}bunb)`} filter={rich ? `url(#${u}crumb)` : undefined} />
          <path d="M64,0 L336,0 L334,8 Q200,14 66,8Z" fill={lighten(it.c, 0.4)} />
        </>
      )}
    </g>
  );
}

/** Un étage du burger, posé à y=0, avec sa hauteur. */
function layer(it: ComposeItem, u: string, rich: boolean): { h: number; el: ReactElement } {
  const rng = rngOf(`layer-${it.id}`);
  switch (it.art) {
    case "patty": {
      const crispy = it.n === 1 || it.id === "poisson";
      const edge = crispy ? blob(rng, 150, 22, 28, 0.16) : blob(rng, 148, 20, 18, 0.08);
      return { h: 38, el: (
        <g transform="translate(200 19)">
          <defs><linearGradient id={`${u}pat${it.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={lighten(it.c, 0.12)} /><stop offset="100%" stopColor={it.c2} /></linearGradient></defs>
          <path d={edge} fill={`url(#${u}pat${it.id})`} filter={rich ? `url(#${u}crumb)` : undefined} />
          {!crispy && Array.from({ length: 22 }, (_, i) => <circle key={i} cx={r2(-135 + rng() * 270)} cy={r2(-12 + rng() * 24)} r={r2(1 + rng() * 2)} fill={it.c2} opacity=".7" />)}
          {crispy && Array.from({ length: 30 }, (_, i) => <circle key={i} cx={r2(-138 + rng() * 276)} cy={r2(-14 + rng() * 26)} r={r2(1.4 + rng() * 2.2)} fill={lighten(it.c, 0.3)} opacity=".75" />)}
          <path d="M-140,-10 Q0,-22 140,-10" stroke="#fff" strokeOpacity=".16" strokeWidth={3} fill="none" />
        </g>) };
    }
    case "cheese": {
      const blue = it.c2 === "#6f8aa8";
      return { h: 9, el: (
        <g>
          <path d={`M62,0 L338,0 L340,6 ${[0, 1, 2].map(() => "").join("")}L312,8 Q306,30 298,8 L232,9 Q226,22 220,9 L150,8 Q140,34 132,8 L72,8 Q62,26 58,6Z`} fill={it.c} />
          <path d="M62,0 L338,0 L338,3 L62,3Z" fill="#fff" opacity=".3" />
          {blue && Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${r2(80 + rng() * 240)},${r2(2 + rng() * 4)} q3,2 7,0`} stroke={it.c2} strokeWidth={1.4} fill="none" />)}
        </g>) };
    }
    case "lettuce": {
      let d = "M54,8"; for (let x = 54; x <= 346; x += 14) d += ` Q${x + 7},${r2(-6 + rng() * 6)} ${x + 14},${r2(4 + rng() * 6)}`;
      let b = ""; for (let x = 346; x >= 54; x -= 12) b += ` Q${x - 6},${r2(20 + rng() * 6)} ${x - 12},${r2(12 + rng() * 4)}`;
      return { h: 16, el: <g><path d={`${d} L346,14 ${b}Z`} fill={it.c} /><path d={`${d}`} stroke={it.c2} strokeWidth={2} fill="none" opacity=".6" /><path d="M90,9 L310,9" stroke="#d9f0b0" strokeWidth={1.4} strokeDasharray="12 18" opacity=".7" /></g> };
    }
    case "tomato": return { h: 13, el: (
      <g>{[120, 280].map((x) => (
        <g key={x}><ellipse cx={x} cy={6.5} rx={84} ry={7} fill={it.c2} /><ellipse cx={x} cy={5} rx={80} ry={5} fill={it.c} />
          {[-40, -12, 18, 46].map((dx) => <ellipse key={dx} cx={x + dx} cy={5} rx={6} ry={2} fill="#ffb199" opacity=".7" />)}</g>))}</g>) };
    case "onion": return { h: 10, el: (
      <g>{[78, 128, 178, 228, 278, 322].map((x, i) => (
        <ellipse key={x} cx={x} cy={5} rx={it.n === 1 ? 26 : 28} ry={it.n === 1 ? 6 : 5} fill={it.n === 1 ? it.c : "none"} stroke={it.n === 1 ? it.c2 : it.c} strokeWidth={it.n === 1 ? 2 : 4} opacity={i % 2 ? .9 : 1} />))}</g>) };
    case "fried-onion": return { h: 14, el: (
      <g>{Array.from({ length: 60 }, (_, i) => { const x = 66 + rng() * 268, y = 2 + rng() * 10; return <path key={i} d={`M${r2(x)},${r2(y)} q4,-4 8,0 t8,0`} stroke={rng() > .4 ? it.c : it.c2} strokeWidth={2.6} fill="none" strokeLinecap="round" />; })}</g>) };
    case "pickles": return { h: 9, el: (
      <g>{[86, 140, 196, 252, 308].map((x) => (
        <g key={x}><ellipse cx={x} cy={4.5} rx={24} ry={5} fill={it.c} stroke={it.c2} strokeWidth={1.6} /><ellipse cx={x} cy={4} rx={14} ry={2} fill="#d6e8a0" opacity=".5" /></g>))}</g>) };
    case "bacon": return { h: 12, el: (
      <g>{[0, 1].map((k) => {
        let d = `M${58 + k * 20},${4 + k * 4}`; for (let x = 58 + k * 20; x < 330; x += 24) d += ` q12,${k ? 6 : -6} 24,0`;
        return <g key={k}><path d={d} stroke={it.c} strokeWidth={8} fill="none" strokeLinecap="round" /><path d={d} stroke={it.c2} strokeWidth={2} fill="none" opacity=".8" /></g>;
      })}</g>) };
    case "egg": return { h: 18, el: (
      <g><path d={`M${r2(60)},14 ${blob(rng, 140, 9, 14, 0.2).replace(/^M/, "M").slice(0, 0)}Q120,2 200,4 Q290,0 340,14 Q200,22 60,14Z`} fill="#fbf8f1" />
        <ellipse cx={200} cy={4} rx={34} ry={13} fill={it.c2} /><ellipse cx={192} cy={-1} rx={12} ry={4} fill="#fff" opacity=".5" /></g>) };
    case "avocado": return { h: 10, el: (
      <g>{[90, 150, 210, 270, 316].map((x) => (
        <g key={x}><path d={`M${x - 30},6 Q${x},-6 ${x + 30},6 Q${x},12 ${x - 30},6Z`} fill={it.c} stroke={it.c2} strokeWidth={2} /></g>))}</g>) };
    case "sauce": {
      let d = "M60,0 L340,0 L340,4";
      for (let x = 340; x > 60; x -= 28) { const deep = 6 + rng() * 16; d += ` L${x - 6},4 Q${x - 10},${r2(deep)} ${x - 14},4`; }
      return { h: 5, el: <g><path d={`${d} L60,4Z`} fill={it.c} /><path d="M70,1 L330,1" stroke="#fff" strokeOpacity=".35" strokeWidth={1.2} /></g> };
    }
    default: return { h: 8, el: <rect x={70} y={0} width={260} height={8} rx={4} fill={it.c} /> };
  }
}

function Burger({ picks, fresh, phase, brand, u, rich, className }: P) {
  const bun = picks.find((p) => p.step === "pain") ?? { id: "x", step: "pain", label: "", en: "", price: 0, art: "bun", c: "#e3a24f", c2: "#b86a24" } as ComposeItem;
  const order = ["sauce", "viande", "fromage", "garniture"];
  const meats = picks.filter((p) => p.step === "viande"), cheeses = picks.filter((p) => p.step === "fromage");
  const sauces = picks.filter((p) => p.step === "sauce"), gar = picks.filter((p) => p.step === "garniture");
  // Fromage fondu sur chaque steak, sauce sur le pain du bas.
  const stack: ComposeItem[] = [...sauces.slice(0, 1)];
  meats.forEach((m, i) => { stack.push(m); if (cheeses[i]) stack.push(cheeses[i]); });
  stack.push(...cheeses.slice(meats.length), ...gar, ...sauces.slice(1));
  void order;
  const layers = stack.map((it) => ({ it, ...layer(it, u, rich) }));
  const total = 48 + layers.reduce((s, l) => s + l.h, 0) + 80;
  const k = Math.min(1, 300 / total);
  let y = 340 - 48;
  const placed = layers.map((l) => { y -= l.h; return { ...l, y: y }; });
  const closed = phase !== "compose";
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        {shadow(u)}
        <filter id={`${u}crumb`} x="-5%" y="-10%" width="110%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="4" result="n" />
          <feDiffuseLighting in="n" surfaceScale="1.4" lightingColor="#fff" result="l"><feDistantLight azimuth="235" elevation="55" /></feDiffuseLighting>
          <feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1=".55" k2="0" k3=".55" k4="0" result="m" />
          <feComposite in="m" in2="SourceAlpha" operator="in" />
        </filter>
        <radialGradient id={`${u}board`} cx="50%" cy="40%" r="60%"><stop offset="0%" stopColor="#8a5a34" /><stop offset="100%" stopColor="#4a2c16" /></radialGradient>
        <linearGradient id={`${u}kraft`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d4ab72" /><stop offset="100%" stopColor="#a87c45" /></linearGradient>
      </defs>
      {/* Planche en bois */}
      <ellipse cx={200} cy={352} rx={178} ry={28} fill={`url(#${u}board)`} />
      <ellipse cx={200} cy={346} rx={170} ry={22} fill="#9c6a3e" />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M${60 + i * 6},${340 + i * 3} Q200,${334 + i * 4} ${340 - i * 6},${340 + i * 3}`} stroke="#7a4e2a" strokeWidth={.8} fill="none" opacity=".5" />)}
      <ellipse cx={200} cy={342} rx={150} ry={10} fill="#000" opacity=".35" />
      <g transform={`translate(200 340) scale(${r2(k)}) translate(-200 -340)`} filter={rich ? `url(#${u}sh)` : undefined}>
        <g transform={`translate(0 ${340 - 48})`}><Bun it={bun} top={false} u={u} rich={rich} /></g>
        {placed.map((l, i) => (
          <g key={`${l.it.id}-${i}`} transform={`translate(0 ${r2(l.y)})`}>
            <g className={inCls(fresh, l.it.id, "cp-fall")}>{l.el}</g>
          </g>
        ))}
        <g transform={`translate(0 ${r2(y - 74)})`}>
          <g className={closed ? "cp-fall-top" : "cp-hover"}><Bun it={bun} top u={u} rich={rich} /></g>
        </g>
        {/* Pique en bois avec le nom du restaurant */}
        {closed && (
          <g className="cp-pick" transform={`translate(214 ${r2(y - 128)})`}>
            <rect x={-2} y={0} width={4} height={110} rx={2} fill="#d9b98a" />
            <path d="M2,6 L64,6 L56,20 L64,34 L2,34Z" fill="var(--accent, #c2410c)" />
            <text x={30} y={24} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#fff" letterSpacing={.6}>{(brand ?? "").slice(0, 10).toUpperCase()}</text>
          </g>
        )}
      </g>
      {closed && (
        <g className="cp-wrap">
          <path d="M44,400 L60,300 Q200,286 340,300 L356,400Z" fill={`url(#${u}kraft)`} />
          <path d="M60,300 Q200,286 340,300 L338,310 Q200,296 62,310Z" fill="#e5c391" />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${70 + i * 32},${300 - (i % 2)} l-4,100`} stroke="#8a6234" strokeOpacity=".18" strokeWidth={1} />)}
          <circle cx={200} cy={350} r={30} fill="none" stroke="#5a3814" strokeOpacity=".55" strokeWidth={1.6} />
          <text x={200} y={354} textAnchor="middle" fontSize={11} fontWeight={700} fill="#5a3814" fillOpacity=".7" letterSpacing={1}>{(brand ?? "").slice(0, 14).toUpperCase()}</text>
        </g>
      )}
    </svg>
  );
}

/* ———————————————————— BOL ET ASSIETTE (vus du dessus) ———————————————————— */

/** Un morceau d'ingrédient centré sur 0,0. */
function Bit({ it, seed }: { it: ComposeItem; seed: string }): ReactElement {
  const rng = rngOf(seed);
  const rot = r2(rng() * 360);
  switch (it.art) {
    case "cubes": return (
      <g transform={`rotate(${rot})`}><rect x={-8} y={-8} width={16} height={16} rx={3.4} fill={it.c} /><rect x={-8} y={-8} width={16} height={6} rx={3} fill="#fff" opacity=".18" />
        {it.n === 1 && <path d="M-7,-2 Q0,-5 7,-1 M-7,4 Q0,1 7,5" stroke="#ffe3d4" strokeWidth={1.3} fill="none" opacity=".85" />}
        <rect x={-8} y={2} width={16} height={6} rx={3} fill={it.c2 ?? it.c} opacity=".5" /></g>);
    case "slices": {
      if (it.n === 2) { const alt = rng() > .5; return <g transform={`rotate(${rot})`}><ellipse rx={15} ry={9} fill={alt ? it.c : it.c2} /><path d="M-10,-3 L10,-3 M-10,3 L10,3" stroke="#3a1e0e" strokeWidth={1.6} opacity=".45" /></g>; }
      if (it.n === 1) return <g transform={`rotate(${rot})`}><circle r={9} fill={it.c} /><circle r={6} fill={lighten(it.c, .2)} /><circle cx={-2} cy={-1} r={1.3} fill="#ffe1a8" /><circle cx={2} cy={2} r={1.3} fill="#ffe1a8" /><ellipse cx={-3} cy={-4} rx={2.6} ry={1.3} fill="#fff" opacity=".4" /></g>;
      return <g><circle r={11} fill={it.c2} /><circle r={9.5} fill={it.c} />{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={r2(Math.cos(a * Math.PI / 180) * 4.6)} cy={r2(Math.sin(a * Math.PI / 180) * 4.6)} rx={1.6} ry={1} fill={it.c2 === "#d6336c" ? "#f6d6e0" : "#b9d98a"} />)}</g>;
    }
    case "strips": return <g transform={`rotate(${rot})`}><rect x={-14} y={-3.2} width={28} height={6.4} rx={3.2} fill={it.c} /><rect x={-14} y={-3.2} width={28} height={2.4} rx={1.2} fill="#fff" opacity=".2" />{it.c2 && <path d="M-9,0 L-4,0 M2,0 L8,0" stroke={it.c2} strokeWidth={1.6} strokeLinecap="round" opacity=".7" />}</g>;
    case "leaves": return <g transform={`rotate(${rot})`}><path d="M-16,0 Q-4,-14 16,-2 Q2,12 -16,0Z" fill={rng() > .5 ? it.c : it.c2} /><path d="M-14,0 Q0,-3 14,-2" stroke="#e6f5d0" strokeWidth={1} fill="none" opacity=".7" /></g>;
    case "balls": return <g><circle r={it.n === 2 ? 11 : 5.5} fill={it.c2} /><circle r={it.n === 2 ? 10 : 4.8} fill={it.c} cx={-.6} cy={-.6} /><circle cx={-2} cy={-2} r={it.n === 2 ? 3 : 1.6} fill="#fff" opacity=".35" /></g>;
    case "crescents": return <g transform={`rotate(${rot})`}><path d="M-10,4 A11,11 0 1,1 8,8 L4,3 A5,5 0 1,0 -5,1Z" fill={it.c} /><path d="M-6,-6 l3,4 M0,-9 l0,5 M6,-6 l-2,4" stroke={it.c2} strokeWidth={1.4} /></g>;
    case "sprinkle": {
      const n = it.n ?? 0;
      return <g transform={`rotate(${rot})`}>{n === 2 ? <rect x={-4} y={-.8} width={8} height={1.6} rx={.8} fill={it.c} /> : n === 3 ? <ellipse rx={3.4} ry={2.2} fill={it.c} stroke={it.c2} strokeWidth={.5} /> : n === 1 ? <path d="M-4,0 q2,-3 4,0 t4,0" stroke={it.c} strokeWidth={1.8} fill="none" strokeLinecap="round" /> : <ellipse rx={1.8} ry={1} fill={rng() > .3 ? it.c : it.c2} />}</g>;
    }
    case "fries": return <g transform={`rotate(${rot})`}><rect x={-18} y={-3.2} width={36} height={6.4} rx={1.4} fill={it.c} /><rect x={-18} y={1} width={36} height={2.2} fill={it.c2} opacity=".6" /><rect x={-18} y={-3.2} width={4} height={6.4} fill={it.c2} opacity=".5" /></g>;
    case "herbs": return <g transform={`rotate(${rot})`}><path d="M0,0 Q-5,-7 -1,-12 Q3,-6 0,0Z M0,0 Q6,-4 10,-1 Q5,3 0,0Z M0,0 Q-6,3 -8,8 Q-2,6 0,0Z" fill={it.c} /><path d="M0,0 L-1,-10" stroke={it.c2} strokeWidth={.8} /></g>;
    case "wedges": return <g transform={`rotate(${rot})`}>{it.n === 1
      ? <><path d="M-14,0 A14,14 0 0,1 14,0Z" fill={it.c2} /><path d="M-12,-1 A12,12 0 0,1 12,-1Z" fill={it.c} /><path d="M0,-1 L-7,-9 M0,-1 L0,-11 M0,-1 L7,-9" stroke="#fff6b0" strokeWidth={1} /></>
      : <><path d="M-20,2 Q-2,-14 20,-2 Q0,9 -20,2Z" fill={it.c} /><path d="M-20,2 Q0,9 20,-2 L20,1 Q0,12 -20,4Z" fill={it.c2} /><path d="M-15,1 Q0,-8 15,-1" stroke="#e8f3b0" strokeWidth={1.2} fill="none" opacity=".7" /></>}</g>;
    case "egg": return <g><path d={blob(rng, 22, 19, 10, 0.25)} fill="#fbf8f1" /><circle r={9} fill={it.c2} /><circle cx={-3} cy={-3} r={3} fill="#fff" opacity=".5" /></g>;
    case "grains": return <g transform={`rotate(${rot})`}><ellipse rx={3.4} ry={1.7} fill={it.c} stroke={it.c2} strokeWidth={.4} /></g>;
    default: return <circle r={6} fill={it.c} />;
  }
}

/** Grand élément d'une assiette (plat principal, purée, frites, pâtes…), centré sur 0,0. */
function BigPiece({ it, u, rich }: { it: ComposeItem; u: string; rich: boolean }) {
  const rng = rngOf(`big-${it.id}`);
  switch (it.art) {
    case "steak": return (
      <g>
        {it.n === 1 ? [-36, -12, 12, 36].map((x, i) => (
          <g key={x} transform={`translate(${x} ${i * 3}) rotate(-12)`}><rect x={-12} y={-34} width={24} height={68} rx={10} fill={it.c2} /><rect x={-9} y={-30} width={18} height={60} rx={8} fill="#c05a5a" /><rect x={-5} y={-26} width={10} height={52} rx={5} fill="#d97a74" /></g>))
          : <>
            <path d={blob(rng, 62, 42, 12, 0.12)} fill={it.c2} />
            <path d={blob(rng, 58, 38, 12, 0.12)} fill={it.c} filter={rich ? `url(#${u}crumbv)` : undefined} />
            {[-30, -10, 10, 30].map((x) => <path key={x} d={`M${x - 14},-28 l28,56`} stroke="#2a1006" strokeWidth={4} strokeLinecap="round" opacity=".55" />)}
            <ellipse cx={-14} cy={-14} rx={20} ry={7} fill="#fff" opacity=".12" />
          </>}
      </g>);
    case "fillet": return (
      <g>
        <path d="M-64,4 Q-50,-36 10,-34 Q62,-30 66,0 Q60,32 0,34 Q-52,36 -64,4Z" fill={it.c2} />
        <path d="M-60,4 Q-48,-32 10,-30 Q58,-26 62,0 Q56,28 0,30 Q-48,32 -60,4Z" fill={it.c} filter={rich ? `url(#${u}crumbv)` : undefined} />
        {it.n === 0 ? [-30, -6, 18, 42].map((x) => <path key={x} d={`M${x - 10},-24 l20,48`} stroke="#6b3a12" strokeWidth={3.4} strokeLinecap="round" opacity=".5" />)
          : [-36, -14, 8, 30].map((x) => <path key={x} d={`M${x},-26 q8,26 0,54`} stroke={it.n === 2 ? "#ffd9c6" : "#fff"} strokeWidth={1.6} fill="none" opacity=".6" />)}
        <ellipse cx={-10} cy={-14} rx={26} ry={6} fill="#fff" opacity=".18" />
      </g>);
    case "mash": return (
      <g><path d={blob(rng, 52, 40, 12, 0.18)} fill={it.c2} /><path d={blob(rng, 48, 36, 12, 0.18)} fill={it.c} />
        {[0, 1, 2].map((i) => <path key={i} d={`M${-34 + i * 8},${-10 + i * 10} q30,-14 60,0`} stroke={it.c2} strokeWidth={2.4} fill="none" opacity=".7" />)}
        <ellipse cx={-6} cy={-6} rx={10} ry={5} fill="#f6d36b" opacity=".7" /></g>);
    case "noodles": return (
      <g><circle r={50} fill={it.c2} opacity=".35" />
        {Array.from({ length: 22 }, (_, i) => { const a = rng() * 6.28, r = rng() * 30; const x = Math.cos(a) * r, y = Math.sin(a) * r;
          return <path key={i} d={`M${r2(x - 20)},${r2(y)} q10,${r2(-14 + rng() * 28)} 20,0 t20,0`} stroke={i % 3 ? it.c : it.c2} strokeWidth={4.2} fill="none" strokeLinecap="round" />; })}</g>);
    case "fries": return (
      <g>{Array.from({ length: 26 }, (_, i) => <g key={i} transform={`translate(${r2(-36 + rng() * 72)} ${r2(-30 + rng() * 60)})`}><Bit it={it} seed={`fr-${i}`} /></g>)}</g>);
    case "grains": return (
      <g><path d={blob(rng, 50, 40, 12, 0.14)} fill={it.c} />{Array.from({ length: 90 }, (_, i) => { const a = rng() * 6.28, r = Math.sqrt(rng()) * 44; return <g key={i} transform={`translate(${r2(Math.cos(a) * r)} ${r2(Math.sin(a) * r * .8)})`}><Bit it={it} seed={`g-${i}`} /></g>; })}</g>);
    case "leaves": return <g>{Array.from({ length: 16 }, (_, i) => <g key={i} transform={`translate(${r2(-34 + rng() * 68)} ${r2(-28 + rng() * 56)})`}><Bit it={it} seed={`lv-${i}`} /></g>)}</g>;
    default: return <g>{Array.from({ length: it.art === "balls" ? 7 : 11 }, (_, i) => <g key={i} transform={`translate(${r2(-32 + rng() * 64)} ${r2(-26 + rng() * 52)})`}><Bit it={it} seed={`bp-${it.id}-${i}`} /></g>)}</g>;
  }
}

function Vessel({ picks, fresh, phase, brand, u, rich, className, plate }: P & { plate: boolean }) {
  const closed = phase !== "compose";
  const steps = plate ? { base: "accompagnement", main: "plat", sauce: "sauce", top: "extra" } : { base: "base", main: "proteine", sauce: "sauce", top: "finition" };
  const bases = picks.filter((p) => p.step === steps.base);
  const mains = picks.filter((p) => p.step === steps.main);
  const gar = picks.filter((p) => p.step === "garniture");
  const sauces = picks.filter((p) => p.step === steps.sauce);
  const tops = picks.filter((p) => p.step === steps.top);
  const R = plate ? 186 : 182, IN = plate ? 128 : 160;
  // Bol : la base remplit le fond, les autres ingrédients en parts autour (façon poké).
  const ring = [...mains, ...gar.filter((g) => g.art !== "egg")];
  const egg = gar.find((g) => g.art === "egg");
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        {shadow(u)}
        <filter id={`${u}crumbv`} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="2" seed="8" result="n" />
          <feDiffuseLighting in="n" surfaceScale="1.2" lightingColor="#fff" result="l"><feDistantLight azimuth="225" elevation="58" /></feDiffuseLighting>
          <feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1=".55" k2="0" k3=".55" k4="0" result="m" />
          <feComposite in="m" in2="SourceAlpha" operator="in" />
        </filter>
        <radialGradient id={`${u}cer`} cx="40%" cy="34%" r="70%">
          {plate ? <><stop offset="0%" stopColor="#ffffff" /><stop offset="80%" stopColor="#f1ede6" /><stop offset="100%" stopColor="#d9d2c6" /></>
            : <><stop offset="0%" stopColor="#3b3f46" /><stop offset="70%" stopColor="#23262b" /><stop offset="100%" stopColor="#111316" /></>}
        </radialGradient>
        <radialGradient id={`${u}well`} cx="50%" cy="45%" r="55%">
          {plate ? <><stop offset="0%" stopColor="#fbfaf7" /><stop offset="100%" stopColor="#ebe6dc" /></> : <><stop offset="0%" stopColor="#f3efe6" /><stop offset="100%" stopColor="#cfc7b6" /></>}
        </radialGradient>
        <pattern id={`${u}rice`} width="26" height="22" patternUnits="userSpaceOnUse">
          {[[4, 4, 20], [14, 6, -30], [22, 3, 60], [8, 13, -10], [18, 15, 40], [3, 19, 80], [12, 20, 0], [24, 12, -60]].map(([x, y, a], i) => (
            <ellipse key={i} cx={x} cy={y} rx={3.6} ry={1.7} transform={`rotate(${a} ${x} ${y})`} fill={bases[0]?.c ?? "#fff"} stroke={bases[0]?.c2 ?? "#ddd"} strokeWidth={.5} />))}
        </pattern>
        <radialGradient id={`${u}inner`} cx="50%" cy="50%" r="50%"><stop offset="80%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity=".35" /></radialGradient>
        <linearGradient id={`${u}lid`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#d6b07a" /><stop offset="100%" stopColor="#a97d47" /></linearGradient>
        <radialGradient id={`${u}dome`} cx="36%" cy="32%" r="75%"><stop offset="0%" stopColor="#ffffff" /><stop offset="35%" stopColor="#dfe3e8" /><stop offset="75%" stopColor="#a3aab4" /><stop offset="100%" stopColor="#6b727c" /></radialGradient>
        <radialGradient id={`${u}knob`} cx="35%" cy="30%" r="70%"><stop offset="0%" stopColor="#ffffff" /><stop offset="60%" stopColor="#b9bfc7" /><stop offset="100%" stopColor="#6b727c" /></radialGradient>
        <linearGradient id={`${u}cloche`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f4f5f7" /><stop offset="40%" stopColor="#b9bec6" /><stop offset="60%" stopColor="#e8ebef" /><stop offset="100%" stopColor="#7b828d" /></linearGradient>
      </defs>
      {/* Contenant */}
      <circle cx={200} cy={208} r={R} fill="#000" opacity=".4" />
      <circle cx={200} cy={200} r={R} fill={`url(#${u}cer)`} />
      {!plate && <circle cx={200} cy={200} r={R - 4} fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth={3} />}
      <circle cx={200} cy={200} r={IN} fill={`url(#${u}well)`} />
      {plate && <circle cx={200} cy={200} r={R - 10} fill="none" stroke="#c9b48a" strokeOpacity=".5" strokeWidth={1.2} />}

      {!plate ? (
        <g>
          {/* Base du bol (moitié-moitié si deux bases) */}
          {bases.map((b, i) => (
            <g key={b.id} className={inCls(fresh, b.id, "cp-pour")}>
              <clipPath id={`${u}half${i}`}><rect x={bases.length > 1 && i === 1 ? 200 : 0} y={0} width={bases.length > 1 ? 200 : 400} height={400} /></clipPath>
              <g clipPath={`url(#${u}half${i})`}>
                <circle cx={200} cy={200} r={IN - 4} fill={b.art === "grains" ? b.c : b.c2} />
                {b.art === "grains" && (i === 0 || bases[0]?.art !== "grains")
                  ? <circle cx={200} cy={200} r={IN - 4} fill={i === 0 ? `url(#${u}rice)` : b.c} />
                  : Array.from({ length: 46 }, (_, k) => { const rng = rngOf(`base-${b.id}-${k}`); const a = rng() * 6.28, r = Math.sqrt(rng()) * (IN - 18); return <g key={k} transform={`translate(${r2(200 + Math.cos(a) * r)} ${r2(200 + Math.sin(a) * r)})`}>{b.art === "noodles" ? <path d="M-14,0 q7,-8 14,0 t14,0" stroke={k % 3 ? b.c : b.c2} strokeWidth={4} fill="none" strokeLinecap="round" transform={`rotate(${r2(rng() * 180)})`} /> : <Bit it={b} seed={`bs-${b.id}-${k}`} />}</g>; })}
              </g>
            </g>
          ))}
          <circle cx={200} cy={200} r={IN} fill={`url(#${u}inner)`} />
          {/* Ingrédients en parts */}
          <g filter={rich ? `url(#${u}sh)` : undefined}>
            {ring.map((it, i) => {
              const N = Math.max(ring.length, 1);
              const a = (i / N) * Math.PI * 2 - Math.PI / 2;
              const span = (Math.PI * 2) / N;
              const inner = egg || N > 1 ? 40 : 0, outer = IN - 22;
              // Chaque ingrédient remplit sa part du bol (comme un vrai poké), plus ou moins serré selon sa taille.
              const per: Record<string, number> = { cubes: 20, strips: 24, balls: 48, slices: 15, crescents: 11, leaves: 16, herbs: 16, wedges: 7, grains: 60, egg: 1 };
              const n = Math.round((per[it.art] ?? 16) * Math.min(1.6, 5 / N));
              return (
                <g key={it.id} className={inCls(fresh, it.id)}>
                  {it.art === "wedges"
                    ? Array.from({ length: n }, (_, k) => {
                      const ang = a - span * .36 + (k / Math.max(n - 1, 1)) * span * .72, rr = (inner + outer) / 2 + 4;
                      return <g key={k} transform={`translate(${r2(200 + Math.cos(ang) * rr)} ${r2(200 + Math.sin(ang) * rr)}) rotate(${r2((ang * 180) / Math.PI + 90)}) scale(1.6)`}><Bit it={{ ...it, n: it.n }} seed={`rb-${it.id}-0`} /></g>;
                    })
                    : Array.from({ length: n }, (_, k) => {
                      const rng = rngOf(`ring-${it.id}-${k}`);
                      const ang = a + (rng() - .5) * span * .86;
                      const rr = inner + Math.sqrt(rng()) * (outer - inner);
                      return <g key={k} transform={`translate(${r2(200 + Math.cos(ang) * rr)} ${r2(200 + Math.sin(ang) * rr)}) scale(1.45)`}><Bit it={it} seed={`rb-${it.id}-${k}`} /></g>;
                    })}
                </g>
              );
            })}
            {egg && <g transform="translate(200 200) scale(1.5)"><g className={inCls(fresh, egg.id)}><Bit it={egg} seed="egg-c" /></g></g>}
          </g>
        </g>
      ) : (
        <g filter={rich ? `url(#${u}sh)` : undefined}>
          {/* Assiette : la sauce en trait de pinceau, l'accompagnement à gauche, le plat à droite */}
          {sauces.map((s) => (
            <g key={s.id} className={inCls(fresh, s.id, "cp-pour")}>
              <path d="M168,300 C230,318 312,286 322,214" stroke={s.c} strokeWidth={22} fill="none" strokeLinecap="round" opacity=".9" />
              <path d="M150,292 C150,292 160,298 170,300" stroke={s.c} strokeWidth={10} fill="none" strokeLinecap="round" opacity=".8" />
              <path d="M180,300 C236,312 300,286 312,224" stroke="#fff" strokeOpacity=".28" strokeWidth={3} fill="none" strokeLinecap="round" />
              {[[332, 186, 5], [338, 168, 3.4], [140, 288, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={s.c} opacity=".85" />)}
            </g>
          ))}
          {bases.map((b, i) => (
            <g key={b.id} transform={`translate(${bases.length > 1 ? (i ? 158 : 128) : 134} ${bases.length > 1 ? (i ? 262 : 150) : 200}) scale(${bases.length > 1 ? 1.05 : 1.35})`}>
              <g className={inCls(fresh, b.id)}><BigPiece it={b} u={u} rich={rich} /></g>
            </g>
          ))}
          {mains.map((m) => (
            <g key={m.id} transform="translate(262 196) scale(1.35)"><g className={inCls(fresh, m.id)}><BigPiece it={m} u={u} rich={rich} /></g></g>
          ))}
          {gar.map((g) => <g key={g.id} className={inCls(fresh, g.id)} transform="translate(200 120)"><Bit it={g} seed={`pg-${g.id}`} /></g>)}
        </g>
      )}

      {/* Sauce en filet */}
      {!plate && sauces.map((s, i) => {
        const rng = rngOf(`drz-${s.id}`);
        let d = plate ? `M${206 + i * 10},${128 + i * 8}` : `M${110},${150 + i * 26}`;
        if (plate) d += ` q-40,70 0,140 q30,20 80,6`;
        else for (let k = 0; k < 6; k++) d += ` q15,${r2(-24 + rng() * 10)} 30,${r2(6 + rng() * 10)}`;
        return (
          <g key={s.id} className={inCls(fresh, s.id, "cp-pour")}>
            <path d={d} stroke={s.c} strokeWidth={plate ? 9 : 4.6} fill="none" strokeLinecap="round" opacity=".95" />
            <path d={d} stroke="#fff" strokeOpacity=".3" strokeWidth={1.2} fill="none" transform="translate(-1 -1.5)" />
          </g>
        );
      })}
      {/* Touche finale saupoudrée */}
      {tops.map((t) => (
        <g key={t.id} className={inCls(fresh, t.id)}>
          {t.art === "egg" ? <g transform="translate(262 186)"><Bit it={t} seed="egg-p" /></g>
            : t.art === "wedges" ? <g transform="translate(300 270) rotate(30)"><Bit it={t} seed="lem" /></g>
              : Array.from({ length: t.art === "herbs" ? 8 : t.art === "slices" ? 5 : 40 }, (_, k) => {
                const rng = rngOf(`top-${t.id}-${k}`); const a = rng() * 6.28, r = Math.sqrt(rng()) * (plate ? 100 : 130);
                return <g key={k} transform={`translate(${r2(200 + Math.cos(a) * r)} ${r2(200 + Math.sin(a) * r)}) scale(${t.art === "sprinkle" ? 1.2 : 1})`}><Bit it={t} seed={`tb-${t.id}-${k}`} /></g>;
              })}
        </g>
      ))}
      {/* Fermeture : couvercle kraft (bol) ou cloche (assiette) */}
      {closed && !plate && (
        <g className="cp-lid">
          <circle cx={200} cy={200} r={R + 4} fill={`url(#${u}lid)`} />
          <circle cx={200} cy={200} r={R - 8} fill="none" stroke="#8a6234" strokeOpacity=".4" strokeWidth={2} />
          <circle cx={200} cy={200} r={64} fill="var(--accent, #c2410c)" />
          <circle cx={200} cy={200} r={58} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth={1} strokeDasharray="2 3" />
          <text x={200} y={196} textAnchor="middle" fontSize={15} fontWeight={700} fill="#fff" letterSpacing={.5}>{(brand ?? "").slice(0, 14)}</text>
          <text x={200} y={216} textAnchor="middle" fontSize={8.5} fill="#fff" letterSpacing={2.4} opacity=".85">FAIT POUR VOUS</text>
          <g transform="translate(330 120) rotate(62)"><rect x={-4} y={-130} width={7} height={250} rx={3} fill="#e3c99c" /><rect x={8} y={-126} width={7} height={250} rx={3} fill="#d9bd8c" /></g>
        </g>
      )}
      {closed && plate && (
        <g className="cp-cloche">
          {/* Cloche vue du dessus : dôme argenté, reflets, bouton au centre */}
          <circle cx={204} cy={212} r={168} fill="#000" opacity=".3" />
          <circle cx={200} cy={200} r={166} fill={`url(#${u}dome)`} />
          <circle cx={200} cy={200} r={166} fill="none" stroke="#6f7680" strokeWidth={4} />
          <circle cx={200} cy={200} r={160} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth={1.5} />
          <path d="M84,150 A128,128 0 0,1 170,78" stroke="#fff" strokeOpacity=".85" strokeWidth={10} fill="none" strokeLinecap="round" />
          <path d="M70,196 A132,132 0 0,1 76,170" stroke="#fff" strokeOpacity=".6" strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M300,300 A140,140 0 0,1 250,330" stroke="#fff" strokeOpacity=".25" strokeWidth={8} fill="none" strokeLinecap="round" />
          <circle cx={204} cy={206} r={26} fill="#000" opacity=".25" />
          <circle cx={200} cy={200} r={24} fill={`url(#${u}knob)`} stroke="#59606a" strokeWidth={2} />
          <circle cx={194} cy={194} r={8} fill="#fff" opacity=".55" />
        </g>
      )}
    </svg>
  );
}

/* ———————————————————— GÂTEAU ———————————————————— */

function Cake({ picks, fresh, phase, brand, message, u, rich, className }: P) {
  const size = Number(picks.find((p) => p.step === "taille")?.n ?? 1);
  const sponge = picks.find((p) => p.step === "biscuit");
  const icing = picks.find((p) => p.step === "nappage");
  const decor = picks.filter((p) => p.step === "decor");
  const naked = !icing || icing.c === "transparent";
  const drip = icing?.n === 1;
  const dims = [[250, 92], [190, 80], [136, 70]].slice(0, size);
  const k = size === 3 ? .82 : size === 2 ? .92 : 1.08;
  let y = 330;
  const tiers = dims.map(([w, h]) => { y -= h; return { w, h, y }; });
  const topT = tiers[tiers.length - 1];
  const closed = phase !== "compose";
  const has = (id: string) => decor.some((d) => d.id === id);
  const fill = naked ? sponge?.c ?? "#f3dca0" : drip ? icing!.c2! : icing!.c;
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        {shadow(u)}
        <linearGradient id={`${u}tierg`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#000" stopOpacity=".18" /><stop offset="30%" stopColor="#fff" stopOpacity=".14" /><stop offset="70%" stopColor="#fff" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <linearGradient id={`${u}stand`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#c9ccd2" /><stop offset="45%" stopColor="#fbfbfc" /><stop offset="100%" stopColor="#8e949d" /></linearGradient>
        <linearGradient id={`${u}gold`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fbe7a1" /><stop offset="50%" stopColor="#d4a83c" /><stop offset="100%" stopColor="#9a7420" /></linearGradient>
      </defs>
      {/* Présentoir */}
      <ellipse cx={200} cy={386} rx={70} ry={8} fill="#000" opacity=".35" />
      <path d="M178,340 L222,340 L232,384 L168,384Z" fill={`url(#${u}stand)`} />
      <ellipse cx={200} cy={336} rx={170} ry={14} fill={`url(#${u}stand)`} />
      <ellipse cx={200} cy={332} rx={166} ry={10} fill="#f4f5f7" />
      <g transform={`translate(200 330) scale(${k}) translate(-200 -330)`} filter={rich ? `url(#${u}sh)` : undefined}>
        {tiers.map((t, i) => {
          const x = 200 - t.w / 2;
          return (
            <g key={i} className={inCls(fresh, `tier-${i}`, "cp-fall")}>
              <rect x={x} y={t.y} width={t.w} height={t.h} rx={6} fill={fill} />
              {naked && sponge && [0.28, 0.58].map((f) => <rect key={f} x={x + 2} y={t.y + t.h * f} width={t.w - 4} height={7} fill={sponge.c2} opacity=".92" />)}
              {naked && <rect x={x} y={t.y} width={t.w} height={t.h} rx={6} fill="#fff" opacity=".22" style={{ mixBlendMode: "screen" }} />}
              {!naked && drip && (() => {
                const rng = rngOf(`drip-${i}`);
                let d = `M${x},${t.y + 4} Q${x},${t.y} ${x + 6},${t.y} L${x + t.w - 6},${t.y} Q${x + t.w},${t.y} ${x + t.w},${t.y + 4}`;
                for (let dx = t.w; dx > 0; dx -= 16) { const l = 8 + rng() * 26; d += ` L${r2(x + dx - 3)},${t.y + 8} Q${r2(x + dx - 8)},${r2(t.y + l + 6)} ${r2(x + dx - 13)},${t.y + 8}`; }
                return <path d={`${d}Z`} fill={icing!.c} />;
              })()}
              <rect x={x} y={t.y} width={t.w} height={t.h} rx={6} fill={`url(#${u}tierg)`} />
              {!naked && !drip && <rect x={x} y={t.y} width={t.w} height={5} rx={2.5} fill="#fff" opacity=".35" />}
              {has("perles") && Array.from({ length: Math.round(t.w / 9) }, (_, n) => <circle key={n} cx={x + 5 + n * 9} cy={t.y + t.h - 3} r={3.6} fill={`url(#${u}gold)`} className={inCls(fresh, "perles")} />)}
              {has("feuille-or") && <g className={inCls(fresh, "feuille-or")}>{[0, 1, 2].map((n) => { const rng = rngOf(`gold-${i}-${n}`); return <path key={n} d={blob(rng, 9, 6, 7, .6)} transform={`translate(${r2(x + 20 + rng() * (t.w - 40))} ${r2(t.y + 12 + rng() * (t.h - 24))})`} fill={`url(#${u}gold)`} />; })}</g>}
            </g>
          );
        })}
        {/* Décor du dessus */}
        {topT && (
          <g>
            {has("copeaux") && <g className={inCls(fresh, "copeaux")}>{Array.from({ length: 22 }, (_, n) => { const rng = rngOf(`sh-${n}`); return <path key={n} d={`M0,0 q5,-4 10,0`} stroke={n % 3 ? "#4a2a1a" : "#7a4a2a"} strokeWidth={3} fill="none" strokeLinecap="round" transform={`translate(${r2(200 - topT.w / 2 + 10 + rng() * (topT.w - 30))} ${r2(topT.y - 2 - rng() * 6)}) rotate(${r2(rng() * 60 - 30)})`} />; })}</g>}
            {has("fruits-rouges") && <g className={inCls(fresh, "fruits-rouges")}>{Array.from({ length: 12 }, (_, n) => { const rng = rngOf(`berry-${n}`); const bx = 200 - topT.w / 2 + 18 + rng() * (topT.w - 36), by = topT.y - 6 - rng() * 12;
              return n % 3 === 0 ? <g key={n} transform={`translate(${r2(bx)} ${r2(by)})`}><circle r={6} fill="#3b1d5a" /><circle cx={-2} cy={-2} r={1.6} fill="#fff" opacity=".4" /></g>
                : <g key={n} transform={`translate(${r2(bx)} ${r2(by)}) rotate(${r2(rng() * 40 - 20)})`}><path d="M-7,-4 Q0,-9 7,-4 Q6,6 0,10 Q-6,6 -7,-4Z" fill="#c8102e" /><path d="M-5,-5 l2,-3 l3,3 l3,-3 l2,3" stroke="#3f8a22" strokeWidth={2} fill="none" />{[[-3, 0], [2, 1], [0, 5], [-2, 4], [3, -2]].map(([a, b], m) => <circle key={m} cx={a} cy={b} r={.7} fill="#ffe08a" />)}</g>; })}</g>}
            {has("macarons") && <g className={inCls(fresh, "macarons")}>{[-1, 0, 1].map((n) => { const colors = ["#f4b6c2", "#b8d8a8", "#f6d38a"]; return <g key={n} transform={`translate(${200 + n * 30} ${topT.y - 14}) rotate(${n * 12})`}><rect x={-14} y={-12} width={28} height={10} rx={5} fill={colors[n + 1]} /><rect x={-13} y={-3} width={26} height={5} rx={2} fill="#fbf3e8" /><rect x={-14} y={2} width={28} height={10} rx={5} fill={colors[n + 1]} /></g>; })}</g>}
            {has("bougies") && <g className={inCls(fresh, "bougies")}>{[-24, -8, 8, 24].map((dx, n) => <g key={dx} transform={`translate(${200 + dx} ${topT.y - (has("macarons") ? 30 : 2)})`}><rect x={-2.6} y={-34} width={5.2} height={34} rx={2} fill={n % 2 ? "#fbf3e8" : "var(--accent, #c2410c)"} /><path d="M0,-46 Q5,-39 0,-35 Q-5,-39 0,-46Z" fill="#ffb347" className="cp-flame" /><circle cy={-40} r={9} fill="#ffcf6b" opacity=".25" /></g>)}</g>}
            {has("fleurs") && <g className={inCls(fresh, "fleurs")}>{[[200 + topT.w / 2 - 14, topT.y + 4, 1], [200 + topT.w / 2 - 2, topT.y + 26, .8], [200 + (tiers[0]?.w ?? 200) / 2 - 10, (tiers[1]?.y ?? topT.y) + 10, .9]].slice(0, size + 1).map(([fx, fy, s], n) => (
              <g key={n} transform={`translate(${fx} ${fy}) scale(${s})`}><RoseHead c="#fbf3f4" c2="#e9a0ad" seed={`cf-${n}`} r={15} /><path d="M10,6 Q22,2 26,10 Q16,14 10,6Z" fill="#7fa66a" /></g>))}</g>}
            {message?.trim() && (
              <g transform={`translate(200 ${topT.y - (has("bougies") ? 64 : has("macarons") ? 40 : 18)})`} className="cp-pop">
                <rect x={-62} y={-16} width={124} height={30} rx={6} fill="#fbf6ec" stroke="#d9c7a6" />
                <text y={4} textAnchor="middle" fontSize={13} fontStyle="italic" fill="#5a3424" fontFamily="Georgia, serif">{message.slice(0, 22)}</text>
              </g>
            )}
          </g>
        )}
      </g>
      {/* Boîte pâtissière */}
      {closed && (
        <g className="cp-box">
          <rect x={40} y={70} width={320} height={276} rx={6} fill="#fbf8f2" />
          <rect x={40} y={70} width={320} height={276} rx={6} fill="none" stroke="#e2d8c6" strokeWidth={2} />
          <rect x={96} y={130} width={208} height={120} rx={8} fill="#000" opacity=".08" />
          <rect x={186} y={70} width={28} height={276} fill="var(--accent, #c2410c)" opacity=".92" />
          <path d="M200,72 C160,30 130,56 168,72 C130,88 160,110 200,74 C240,110 270,88 232,72 C270,56 240,30 200,72Z" fill="var(--accent, #c2410c)" />
          <circle cx={200} cy={72} r={8} fill="var(--accent, #c2410c)" stroke="#fff" strokeOpacity=".35" />
          <text x={200} y={300} textAnchor="middle" fontSize={20} fontStyle="italic" fill="#3b2a20" fontFamily="Georgia, serif">{(brand ?? "").slice(0, 22)}</text>
          <text x={200} y={322} textAnchor="middle" fontSize={8.5} letterSpacing={3} fill="#8a7a66">PÂTISSERIE · FAIT MAIN</text>
        </g>
      )}
    </svg>
  );
}

/* ———————————————————— BOUQUET ———————————————————— */

function RoseHead({ c, c2, seed, r = 22 }: { c: string; c2: string; seed: string; r?: number }) {
  const rng = rngOf(seed);
  return (
    <g>
      <circle r={r} fill={c2} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={blob(rng, r * .95, r * .8, 7, .3)} fill={c} opacity=".9" transform={`rotate(${i * 72}) translate(${r * .1} 0)`} />)}
      {/* Cœur de la rose : pétales enroulés en spirale */}
      <path d={Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * Math.PI * 2 * 2.6, rr = r * .74 * (1 - t) + 1; return `${i ? "L" : "M"}${r2(Math.cos(a) * rr)},${r2(Math.sin(a) * rr * .92)}`; }).join("")}
        stroke={c2} strokeWidth={r * .09} fill="none" strokeLinecap="round" opacity=".85" />
      <circle r={r * .5} fill={c} opacity=".35" />
      <circle r={r * .14} fill={c2} />
      <ellipse cx={-r * .3} cy={-r * .35} rx={r * .3} ry={r * .14} fill="#fff" opacity=".25" />
    </g>
  );
}

function Flower({ it, seed }: { it: ComposeItem; seed: string }) {
  const rng = rngOf(seed);
  const c2 = it.c2 ?? it.c;
  switch (it.art) {
    case "rose": return <RoseHead c={it.c} c2={c2} seed={seed} />;
    case "peony": return <g>{Array.from({ length: 14 }, (_, i) => <ellipse key={i} rx={r2(14 + rng() * 6)} ry={r2(9 + rng() * 4)} cx={r2(Math.cos(i) * 10)} cy={r2(Math.sin(i) * 8)} fill={i % 3 ? it.c : c2} opacity=".85" transform={`rotate(${r2(rng() * 180)})`} />)}<circle r={8} fill={c2} opacity=".7" /></g>;
    case "tulip": return <g transform="translate(0 4)"><path d="M-13,-4 Q-16,-26 -4,-30 Q0,-14 0,-4Z" fill={it.c} /><path d="M13,-4 Q16,-26 4,-30 Q0,-14 0,-4Z" fill={it.c} /><path d="M-10,-2 Q0,-34 10,-2 Q0,8 -10,-2Z" fill={c2} /><path d="M-6,-8 Q0,-26 4,-10" stroke="#fff" strokeOpacity=".3" strokeWidth={2} fill="none" /></g>;
    case "sunflower": return <g>{Array.from({ length: 18 }, (_, i) => <ellipse key={i} rx={5} ry={13} cy={-20} fill={it.c} transform={`rotate(${i * 20})`} />)}<circle r={14} fill={c2} />{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={r2(Math.cos(i * 2.4) * Math.sqrt(i) * 3)} cy={r2(Math.sin(i * 2.4) * Math.sqrt(i) * 3)} r={1.2} fill="#2a1608" />)}</g>;
    case "ranunculus": return <g>{[22, 18, 14, 10, 6].map((r, i) => <circle key={r} r={r} fill={i % 2 ? it.c : c2} stroke={c2} strokeOpacity=".5" />)}<circle r={3} fill="#6a8a3a" /></g>;
    case "lily": return <g>{Array.from({ length: 6 }, (_, i) => <path key={i} d="M0,0 Q-7,-16 0,-30 Q7,-16 0,0Z" fill={it.c} stroke={c2} strokeWidth={.8} transform={`rotate(${i * 60 + 30})`} />)}{Array.from({ length: 6 }, (_, i) => <path key={i} d="M0,0 L0,-14" stroke={c2} strokeWidth={1.4} transform={`rotate(${i * 60})`} />)}<circle r={3} fill="#d98a2a" /></g>;
    case "lavender": return <g>{Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={i % 2 ? 3 : -3} cy={-i * 5} rx={3.6} ry={2.4} fill={i % 3 ? it.c : c2} />)}</g>;
    case "gyps": return <g>{Array.from({ length: 16 }, (_, i) => { const x = (rng() - .5) * 34, y = (rng() - .5) * 26; return <g key={i}><path d={`M0,10 L${r2(x)},${r2(y)}`} stroke="#9fb08a" strokeWidth={.6} /><circle cx={r2(x)} cy={r2(y)} r={2.2} fill={it.c} /></g>; })}</g>;
    case "foliage": return (
      <g>{it.n === 2 ? Array.from({ length: 10 }, (_, i) => <path key={i} d={`M0,${-i * 6} l${i % 2 ? 12 : -12},-4`} stroke={it.c} strokeWidth={3} strokeLinecap="round" />)
        : it.n === 1 ? Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={i % 2 ? 6 : -6} cy={-i * 7} rx={8} ry={2.6} fill={i % 2 ? it.c : c2} transform={`rotate(${i % 2 ? -30 : 30} ${i % 2 ? 6 : -6} ${-i * 7})`} />)
          : Array.from({ length: 7 }, (_, i) => <circle key={i} cx={i % 2 ? 7 : -7} cy={-i * 8} r={6} fill={i % 2 ? it.c : c2} />)}
        <path d="M0,8 L0,-58" stroke="#6b7b5a" strokeWidth={1.4} /></g>);
    default: return <circle r={14} fill={it.c} />;
  }
}

/** Emplacements des fleurs dans le bouquet (en dôme). */
const SLOTS = (() => {
  const out: { x: number; y: number; s: number }[] = [];
  const rows = [{ y: 70, n: 3, w: 70 }, { y: 104, n: 5, w: 130 }, { y: 140, n: 6, w: 170 }, { y: 176, n: 5, w: 160 }, { y: 206, n: 3, w: 100 }];
  rows.forEach((r, ri) => { for (let i = 0; i < r.n; i++) out.push({ x: 200 - r.w / 2 + (r.n > 1 ? (i * r.w) / (r.n - 1) : r.w / 2) + (ri % 2 ? 8 : -6), y: r.y, s: 1.15 - Math.abs(ri - 2) * .06 }); });
  return out;
})();

function Bouquet({ picks, fresh, phase, brand, message, u, rich, className }: P) {
  const flowers = picks.filter((p) => p.step === "fleurs");
  const leaves = picks.filter((p) => p.step === "feuillage");
  const paper = picks.find((p) => p.step === "papier") ?? { c: "#c69c6d", c2: "#a77b4b" } as ComposeItem;
  const ribbon = picks.find((p) => p.step === "ruban") ?? { c: "#b3122e" } as ComposeItem;
  const closed = phase !== "compose";
  const slots = SLOTS.map((s, i) => ({ ...s, it: flowers.length ? flowers[(i * 7 + (i % 3)) % flowers.length] : null, i }));
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        {shadow(u)}
        <linearGradient id={`${u}pap`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor={paper.c2} /><stop offset="45%" stopColor={paper.c} /><stop offset="100%" stopColor={paper.c2} /></linearGradient>
        <linearGradient id={`${u}papf`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={lighten(paper.c, .1)} /><stop offset="100%" stopColor={paper.c2} /></linearGradient>
      </defs>
      {/* Tiges */}
      {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${170 + i * 5},392 Q${190 + i * 2},300 ${120 + i * 14},${150 + (i % 3) * 20}`} stroke="#5e7d42" strokeWidth={3} fill="none" />)}
      {/* Papier : dos */}
      <path d="M200,330 L44,70 Q120,40 200,56 Q280,40 356,70Z" fill={`url(#${u}pap)`} />
      <path d="M200,330 L44,70 Q60,64 76,64Z" fill="#000" opacity=".12" />
      {/* Feuillage derrière les fleurs */}
      {leaves.map((l, li) => (
        <g key={l.id} className={inCls(fresh, l.id, "cp-grow")}>
          {[-62, -36, 34, 60, -12, 14].map((a, i) => <g key={i} transform={`translate(${200 + Math.sin(a * Math.PI / 180) * 70} ${210 - Math.cos(a * Math.PI / 180) * 110 + li * 10}) rotate(${a})`}><Flower it={l} seed={`lf-${l.id}-${i}`} /></g>)}
        </g>
      ))}
      {/* Fleurs */}
      <g filter={rich ? `url(#${u}sh)` : undefined}>
        {slots.map((s) => s.it && (
          <g key={s.i} transform={`translate(${r2(s.x)} ${r2(s.y)}) scale(${r2(s.s)})`}>
            <g className={inCls(fresh, s.it.id, "cp-grow")} style={{ animationDelay: `${(s.i % 6) * 40}ms` }}><Flower it={s.it} seed={`fl-${s.it.id}-${s.i}`} /></g>
          </g>
        ))}
      </g>
      {/* Papier : devant (se referme à l'emballage) */}
      <g className={closed ? "cp-fold" : undefined}>
        <path d="M200,346 L92,196 Q150,226 200,214 Q250,226 308,196Z" fill={`url(#${u}papf)`} />
        <path d="M92,196 Q150,226 200,214 Q250,226 308,196" stroke="#fff" strokeOpacity=".3" strokeWidth={2} fill="none" />
        <path d="M200,346 L140,240" stroke="#000" strokeOpacity=".1" strokeWidth={2} />
      </g>
      {/* Ruban */}
      <g transform="translate(200 300)">
        <rect x={-30} y={-6} width={60} height={12} rx={3} fill={ribbon.c} />
        {closed && (
          <g className="cp-pop">
            <path d="M0,0 C-30,-30 -56,-6 -40,8 C-26,18 -10,8 0,0Z" fill={ribbon.c} stroke="#000" strokeOpacity=".15" />
            <path d="M0,0 C30,-30 56,-6 40,8 C26,18 10,8 0,0Z" fill={ribbon.c} stroke="#000" strokeOpacity=".15" />
            <path d="M-4,4 L-22,56 L-12,50 L-8,60Z M4,4 L22,56 L12,50 L8,60Z" fill={ribbon.c} />
            <circle r={7} fill={ribbon.c} stroke="#000" strokeOpacity=".2" />
          </g>
        )}
      </g>
      {/* Petite carte */}
      {closed && (
        <g className="cp-pop" transform="translate(286 318) rotate(-8)">
          <path d="M-46,-26 L46,-26 L46,26 L-46,26Z" fill="#fbf8f2" stroke="#e0d5c2" />
          <text y={message?.trim() ? -6 : 4} textAnchor="middle" fontSize={11} fontStyle="italic" fill="#3b2a20" fontFamily="Georgia, serif">{(brand ?? "").slice(0, 16)}</text>
          {message?.trim() && <text y={12} textAnchor="middle" fontSize={8.5} fill="#6a5a48">{message.slice(0, 22)}</text>}
        </g>
      )}
    </svg>
  );
}

/* ———————————————————— COUPE ———————————————————— */

/** Formes des coupes : l'arrière (derrière le visage) et le devant (dessus de la tête + mèches qui encadrent le visage). */
const CAP = "M146,178 C138,120 160,80 200,80 C242,80 264,118 256,178 C252,150 244,126 226,118 C206,110 182,114 166,124 C156,132 150,152 146,178Z";
const panels = (h: number, flare: number) =>
  `M146,150 C140,190 ${142 - flare / 2},${h - 50} ${136 - flare},${h} Q${150 - flare / 2},${h + 6} ${162 - flare / 3},${h - 2} C158,${h - 60} 152,200 154,160Z ` +
  `M254,150 C260,190 ${258 + flare / 2},${h - 50} ${264 + flare},${h} Q${250 + flare / 2},${h + 6} ${238 + flare / 3},${h - 2} C242,${h - 60} 248,200 246,160Z`;
const HAIR: Record<number, { back: string; front: string; len: number }> = {
  0: { back: "M142,182 C130,110 160,74 200,74 C240,74 270,110 258,182 C256,200 246,206 240,204 L160,204 C154,206 144,200 142,182Z", front: CAP, len: 206 },
  1: { back: "M150,176 C142,100 164,70 200,70 C236,70 258,100 250,176 L246,190 L154,190Z",
    front: "M150,166 C140,98 170,62 206,64 C242,66 262,98 250,166 C248,140 240,120 222,112 C204,106 180,110 166,118 C158,126 152,144 150,166Z", len: 190 },
  2: { back: "M134,150 C124,70 276,70 266,150 C268,190 272,228 274,246 Q200,256 126,246 C128,228 132,190 134,150Z", front: `${CAP} ${panels(246, 4)}`, len: 248 },
  3: { back: "M130,150 C118,66 282,66 270,150 C274,200 290,260 296,304 Q250,318 200,300 Q150,318 104,304 C110,260 126,200 130,150Z", front: `${CAP} ${panels(306, 14)}`, len: 308 },
  4: { back: "M128,150 C114,62 286,62 272,150 C278,220 300,300 300,372 Q250,384 200,366 Q150,384 100,372 C100,300 122,220 128,150Z", front: `${CAP} ${panels(372, 22)}`, len: 374 },
  5: { back: "M126,150 C112,62 288,62 274,150 C280,200 296,250 300,292 Q250,306 200,290 Q150,306 100,292 C104,250 120,200 126,150Z", front: CAP, len: 296 },
};

/** Boucles : des petits cercles le long du contour (et de la racine), avec un trait de boucle dans chacun. */
function curlsOf(len: number) {
  const rng = rngOf("boucles");
  const out: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, a = Math.PI * (1 + t);
    out.push({ x: r2(200 + Math.cos(a) * 80), y: r2(150 + Math.sin(a) * 78), r: r2(15 + rng() * 6) });
  }
  for (let y = 160; y <= len; y += 18) for (const side of [-1, 1]) {
    const w = 76 + (y - 160) * .22;
    out.push({ x: r2(200 + side * (w + rng() * 8)), y: r2(y + rng() * 6), r: r2(15 + rng() * 6) });
    out.push({ x: r2(200 + side * (w - 22 + rng() * 6)), y: r2(y + 9), r: r2(13 + rng() * 5) });
  }
  for (let x = 124; x <= 276; x += 20) out.push({ x, y: r2(len - 4 + rng() * 8), r: r2(14 + rng() * 5) });
  return out;
}

function Hair({ picks, fresh, phase, u, className }: P) {
  const cut = picks.find((p) => p.step === "coupe")?.n ?? 3;
  const color = picks.find((p) => p.step === "couleur") ?? { id: "x", c: "#5a3a24", c2: "#3e2616" } as ComposeItem;
  const effect = picks.find((p) => p.step === "effet");
  const care = picks.filter((p) => p.step === "soin");
  const closed = phase !== "compose";
  const h = HAIR[cut];
  const light = effect?.c ?? lighten(color.c, .3);
  const curls = cut === 5 ? curlsOf(h.len) : [];
  const shine = care.some((c) => c.id === "brushing");
  const key = `${cut}-${color.id}-${effect?.id ?? ""}`;
  const strands = (n: number, top: number, bottom: number, spread: number) => Array.from({ length: n }, (_, i) => {
    const x = 200 - spread + (i / (n - 1)) * spread * 2;
    const bend = (x - 200) * .25;
    return `M${r2(200 + (x - 200) * .35)},${top} Q${r2(x - bend * .2)},${r2((top + bottom) / 2)} ${r2(x + bend)},${bottom}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}hair`} gradientUnits="userSpaceOnUse" x1="0" y1="70" x2="0" y2={h.len}>
          <stop offset="0%" stopColor={color.c2} /><stop offset="30%" stopColor={color.c} />
          {effect?.n === 2 ? <><stop offset="55%" stopColor={color.c} /><stop offset="100%" stopColor={light} /></>
            : effect?.n === 0 ? <><stop offset="65%" stopColor={lighten(color.c, .1)} /><stop offset="100%" stopColor={light} /></>
              : <stop offset="100%" stopColor={lighten(color.c, .06)} />}
        </linearGradient>
        <radialGradient id={`${u}skin`} cx="45%" cy="38%" r="68%"><stop offset="0%" stopColor="#f2d3bb" /><stop offset="100%" stopColor="#d6a588" /></radialGradient>
        <linearGradient id={`${u}cape`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2b2b2e" /><stop offset="100%" stopColor="#141416" /></linearGradient>
        <radialGradient id={`${u}mirror`} cx="50%" cy="40%" r="60%"><stop offset="0%" stopColor="#4a443e" /><stop offset="100%" stopColor="#1d1b19" /></radialGradient>
        <linearGradient id={`${u}frame`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fbe7a1" /><stop offset="50%" stopColor="#c9993a" /><stop offset="100%" stopColor="#8a6418" /></linearGradient>
        <clipPath id={`${u}oval`}><ellipse cx={200} cy={200} rx={176} ry={194} /></clipPath>
        <clipPath id={`${u}cb`}>{cut === 5 ? curls.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} />) : <path d={h.back} />}</clipPath>
        <clipPath id={`${u}cf`}><path d={h.front} /></clipPath>
      </defs>
      <ellipse cx={200} cy={200} rx={176} ry={194} fill={`url(#${u}mirror)`} />
      <g clipPath={`url(#${u}oval)`}>
        <ellipse cx={120} cy={100} rx={110} ry={36} fill="#fff" opacity=".05" transform="rotate(-32 120 100)" />
        {/* Cheveux derrière */}
        <g key={`b-${key}`} className="cp-fade">
          {cut === 5 ? <><path d={h.back} fill={`url(#${u}hair)`} />{curls.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={`url(#${u}hair)`} />)}</> : <path d={h.back} fill={`url(#${u}hair)`} />}
          <g clipPath={`url(#${u}cb)`}>
            <path d={strands(22, 74, h.len + 10, 96)} stroke={color.c2} strokeOpacity=".35" strokeWidth={1.3} fill="none" />
            {cut === 5 && curls.map((c, i) => <path key={i} d={`M${c.x - c.r * .5},${c.y} a${c.r * .5},${c.r * .5} 0 1,1 ${c.r * .5},${c.r * .5}`} stroke={color.c2} strokeOpacity=".45" strokeWidth={1.4} fill="none" />)}
            {effect?.n === 1 && <path d={strands(9, 90, h.len + 10, 90)} stroke={light} strokeOpacity=".75" strokeWidth={3} fill="none" />}
            {effect?.n === 0 && <path d={strands(7, (h.len + 120) / 2, h.len + 10, 96)} stroke={light} strokeOpacity=".6" strokeWidth={5} fill="none" />}
          </g>
        </g>
        {/* Cou, épaules, cape */}
        <path d="M180,222 L180,266 Q200,280 220,266 L220,222Z" fill="#d6a588" />
        <path d="M180,240 Q200,252 220,240 L220,248 Q200,262 180,248Z" fill="#000" opacity=".12" />
        <path d="M60,400 C64,320 120,286 176,274 Q200,290 224,274 C280,286 336,320 340,400Z" fill={`url(#${u}cape)`} />
        <path d="M176,274 Q200,294 224,274" stroke="#fff" strokeOpacity=".22" strokeWidth={1.4} fill="none" />
        {/* Visage */}
        <ellipse cx={151} cy={176} rx={7} ry={12} fill="#d39c7f" />
        <ellipse cx={249} cy={176} rx={7} ry={12} fill="#d39c7f" />
        <ellipse cx={200} cy={170} rx={48} ry={62} fill={`url(#${u}skin)`} />
        <path d="M177,166 q8,5 16,0 M207,166 q8,5 16,0" stroke="#4a2e22" strokeWidth={1.7} fill="none" strokeLinecap="round" />
        <path d="M176,156 q10,-5 19,-1 M205,155 q10,-4 19,1" stroke={color.c2} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity=".85" />
        <path d="M200,170 q-5,15 1,19" stroke="#b5826a" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <path d="M189,205 q11,6 22,0 q-11,-4 -22,0Z" fill="#c0716a" />
        <ellipse cx={178} cy={190} rx={9} ry={5} fill="#e8a092" opacity=".3" /><ellipse cx={222} cy={190} rx={9} ry={5} fill="#e8a092" opacity=".3" />
        {care.some((c) => c.id === "barbe") && cut <= 1 && <path d="M153,176 Q156,234 200,240 Q244,234 247,176 Q240,210 222,212 Q200,204 178,212 Q160,210 153,176Z M186,200 q14,-6 28,0 q-14,4 -28,0Z" fill={color.c2} opacity=".92" fillRule="evenodd" />}
        {/* Cheveux devant (le dessus de la tête et les mèches qui encadrent le visage) */}
        <g key={`f-${key}`} className="cp-fade">
          {cut === 5
            ? <>{curls.filter((c) => c.y < 130).map((c, i) => <circle key={i} cx={c.x} cy={c.y + 6} r={c.r * .95} fill={`url(#${u}hair)`} />)}
              {curls.filter((c) => c.y < 130).map((c, i) => <path key={`l${i}`} d={`M${c.x - c.r * .45},${c.y + 6} a${c.r * .45},${c.r * .45} 0 1,1 ${c.r * .45},${c.r * .45}`} stroke={color.c2} strokeOpacity=".45" strokeWidth={1.4} fill="none" />)}</>
            : <path d={h.front} fill={`url(#${u}hair)`} />}
          {cut !== 5 && (
            <g clipPath={`url(#${u}cf)`}>
              <path d={strands(18, 80, h.len + 10, 70)} stroke={color.c2} strokeOpacity=".4" strokeWidth={1.2} fill="none" />
              {effect?.n === 1 && <path d={strands(7, 84, h.len + 10, 70)} stroke={light} strokeOpacity=".8" strokeWidth={2.6} fill="none" />}
              {effect?.n === 0 && cut >= 2 && <path d={strands(6, (h.len + 140) / 2, h.len + 10, 80)} stroke={light} strokeOpacity=".6" strokeWidth={4} fill="none" />}
              {cut === 1 && <><rect x={140} y={130} width={20} height={70} fill="#d6a588" opacity=".35" /><rect x={240} y={130} width={20} height={70} fill="#d6a588" opacity=".35" /></>}
            </g>
          )}
          <path d="M166,100 Q196,84 226,92" stroke="#fff" strokeOpacity={shine ? .3 : .12} strokeWidth={shine ? 5 : 3} fill="none" strokeLinecap="round" />
        </g>
      </g>
      {/* Cadre du miroir */}
      <ellipse cx={200} cy={200} rx={180} ry={198} fill="none" stroke={`url(#${u}frame)`} strokeWidth={9} />
      <ellipse cx={200} cy={200} rx={186} ry={204} fill="none" stroke={`url(#${u}frame)`} strokeWidth={1.6} opacity=".7" />
      {fresh.length > 0 && !closed && <g key={fresh.join()} className="cp-sparkle">{[[118, 96], [292, 120], [270, 300]].map(([x, y]) => <path key={x} d={`M${x},${y - 9} L${x + 2},${y - 2} L${x + 9},${y} L${x + 2},${y + 2} L${x},${y + 9} L${x - 2},${y + 2} L${x - 9},${y} L${x - 2},${y - 2}Z`} fill="#fff" />)}</g>}
      {closed && (
        <g clipPath={`url(#${u}oval)`}>
          <g className="cp-shine"><rect x={-200} y={-40} width={110} height={480} fill="#fff" opacity=".2" transform="skewX(-20)" /></g>
        </g>
      )}
    </svg>
  );
}

/* ———————————————————— Vignette d'un choix (boutons) ———————————————————— */

/** Petit dessin d'un choix, dans une coupelle (comme les ingrédients de la pizza). */
export function ItemIcon({ it }: { kind: ComposeKind; it: ComposeItem }) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  let inner: ReactElement;
  const many = (n: number, sc = 1) => <g>{Array.from({ length: n }, (_, i) => { const rng = rngOf(`ic-${it.id}-${i}`); return <g key={i} transform={`translate(${r2((rng() - .5) * 26)} ${r2((rng() - .5) * 22)}) scale(${sc})`}><Bit it={it} seed={`ic-${it.id}-${i}`} /></g>; })}</g>;
  switch (it.art) {
    case "bun": case "patty": case "cheese": case "lettuce": case "tomato": case "onion": case "fried-onion": case "pickles": case "bacon": case "avocado": case "sauce": {
      // Un petit burger : le pain choisi, ou le pain brioché autour de l'ingrédient.
      const bun = it.art === "bun" ? it : { ...it, id: "icon-bun", art: "bun" as const, c: "#e3a24f", c2: "#b86a24", n: 1 };
      const l = it.art === "bun" ? { h: 0, el: null } : layer(it, u, false);
      const k = it.art === "bun" ? .15 : .145;
      inner = <g transform={`scale(${k}) translate(-200 ${r2(-(l.h - 28) / 2)})`}>
        <g transform="translate(0 -78)"><Bun it={bun} top u={u} rich={false} /></g>{l.el}<g transform={`translate(0 ${l.h})`}><Bun it={bun} top={false} u={u} rich={false} /></g></g>;
      break;
    }
    case "egg": inner = <g transform="scale(.9)"><Bit it={it} seed="ic-egg" /></g>; break;
    case "steak": case "fillet": case "mash": case "noodles": inner = <g transform="scale(.36)"><BigPiece it={it} u={u} rich={false} /></g>; break;
    case "grains": inner = many(18, .9); break;
    case "drizzle": inner = <path d="M-14,-6 q7,-8 14,0 t14,0 M-14,4 q7,-8 14,0 t14,0" stroke={it.c} strokeWidth={3.6} fill="none" strokeLinecap="round" />; break;
    case "fries": inner = many(5, .6); break;
    case "tier": inner = <g>{Array.from({ length: it.n ?? 1 }, (_, i) => <rect key={i} x={-16 + i * 5} y={10 - (i + 1) * 9} width={32 - i * 10} height={9} rx={2} fill={i % 2 ? "#f2e6d0" : "#fbf6ee"} stroke="#d9c7a6" strokeWidth={.6} />)}</g>; break;
    case "sponge": inner = <g><rect x={-15} y={-10} width={30} height={20} rx={3} fill={it.c} /><rect x={-15} y={-3} width={30} height={4} fill={it.c2} /></g>; break;
    case "icing": inner = it.c === "transparent" ? <g><rect x={-15} y={-10} width={30} height={20} rx={3} fill="#f3dca0" /><rect x={-15} y={-3} width={30} height={4} fill="#fff6dc" /></g>
      : <g><rect x={-15} y={-10} width={30} height={20} rx={3} fill={it.n === 1 ? it.c2! : it.c} />{it.n === 1 && <path d="M-15,-10 L15,-10 L15,-6 Q12,4 10,-6 Q6,2 3,-6 Q-2,6 -5,-6 Q-9,0 -12,-6 L-15,-6Z" fill={it.c} />}</g>; break;
    case "berries": inner = <g><circle cx={-6} r={6} fill="#c8102e" /><circle cx={6} cy={2} r={5} fill="#3b1d5a" /><circle cx={0} cy={-7} r={4.4} fill="#c8102e" /></g>; break;
    case "macarons": inner = <g><rect x={-12} y={-9} width={24} height={8} rx={4} fill={it.c} /><rect x={-11} y={-2} width={22} height={4} rx={2} fill="#fbf3e8" /><rect x={-12} y={2} width={24} height={8} rx={4} fill={it.c} /></g>; break;
    case "flowers": inner = <g transform="scale(.7)"><RoseHead c={it.c} c2={it.c2!} seed="icf" r={16} /></g>; break;
    case "shavings": inner = <g>{[-8, 0, 8].map((x) => <path key={x} d={`M${x - 5},${x / 3} q5,-4 10,0`} stroke={it.c} strokeWidth={3} fill="none" strokeLinecap="round" />)}</g>; break;
    case "pearls": inner = <g>{[-9, 0, 9, -4.5, 4.5].map((x, i) => <circle key={i} cx={x} cy={i > 2 ? -7 : 0} r={4} fill={it.c} stroke={it.c2} strokeWidth={.6} />)}</g>; break;
    case "candles": inner = <g>{[-6, 6].map((x) => <g key={x}><rect x={x - 2} y={-6} width={4} height={18} rx={1.5} fill={it.c} /><path d={`M${x},-14 q3,4 0,6 q-3,-2 0,-6Z`} fill={it.c2} /></g>)}</g>; break;
    case "gold": inner = <path d={blob(rngOf("icg"), 12, 9, 7, .6)} fill={it.c} stroke={it.c2} />; break;
    case "rose": case "peony": case "tulip": case "sunflower": case "lily": case "lavender": case "gyps": case "ranunculus": case "foliage":
      inner = <g transform={`scale(${it.art === "foliage" || it.art === "lavender" ? .42 : .62}) translate(0 ${it.art === "foliage" || it.art === "lavender" ? 24 : 0})`}><Flower it={it} seed={`icf-${it.id}`} /></g>; break;
    case "wrap": inner = <path d="M0,14 L-16,-12 Q0,-16 16,-12Z" fill={it.c} stroke={it.c2} />; break;
    case "ribbon": inner = <g><path d="M0,0 C-10,-12 -20,-2 -14,4 C-8,8 -4,4 0,0Z M0,0 C10,-12 20,-2 14,4 C8,8 4,4 0,0Z" fill={it.c} stroke="#000" strokeOpacity=".2" /><circle r={3} fill={it.c} /></g>; break;
    case "cut": { const hh = HAIR[it.n ?? 3]; inner = <g transform="scale(.125) translate(-200 -200)">{it.n === 5 ? curlsOf(hh.len).map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill="#6a4630" />) : <path d={hh.back} fill="#6a4630" />}<ellipse cx={200} cy={170} rx={48} ry={62} fill="#e8c0a4" /><path d={hh.front} fill="#7a5238" /></g>; break; }
    case "color": inner = <g><path d="M-8,-14 Q-14,0 -8,14 L8,14 Q14,0 8,-14Z" fill={it.c} /><path d="M-4,-12 Q-6,0 -4,12" stroke={it.c2} strokeWidth={1.4} fill="none" /><path d="M3,-12 Q5,0 3,12" stroke="#fff" strokeOpacity=".3" strokeWidth={1.4} fill="none" /></g>; break;
    case "effect": inner = <g><defs><linearGradient id={`${u}ef`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4a2e1c" /><stop offset="100%" stopColor={it.c} /></linearGradient></defs><path d="M-8,-14 Q-14,0 -8,14 L8,14 Q14,0 8,-14Z" fill={`url(#${u}ef)`} />{it.n === 1 && [-4, 0, 4].map((x) => <path key={x} d={`M${x},-12 L${x},12`} stroke={it.c} strokeWidth={1.6} />)}</g>; break;
    case "care": inner = <g><path d="M0,-12 L3,-3 L12,0 L3,3 L0,12 L-3,3 L-12,0 L-3,-3Z" fill={it.c} /><circle r={2.4} fill="#fff" /></g>; break;
    default: inner = many(it.art === "balls" ? 9 : it.art === "sprinkle" ? 14 : 5, it.art === "sprinkle" ? 1.4 : .8);
  }
  return (
    <svg viewBox="-28 -28 56 56" className="cp-icon" aria-hidden>
      <defs><radialGradient id={`${u}cup`} cx="50%" cy="40%" r="60%"><stop offset="0%" stopColor="#fbf8f2" /><stop offset="100%" stopColor="#d9d1c2" /></radialGradient></defs>
      <circle r={26} fill={`url(#${u}cup)`} /><circle r={21} fill="#efe9de" />
      <circle r={21} fill="none" stroke="#000" strokeOpacity=".08" strokeWidth={3} />
      {inner}
    </svg>
  );
}

/** Éclaircit une couleur #rrggbb (0 à 1). */
export function lighten(hex: string, k: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}
