"use client";

/* Décors de fêtes : neige et traîneau du Père Noël, citrouilles et chauves-souris d'Halloween, œufs de Pâques…
   Tout est dessiné ici (SVG + CSS), sans image ni IA : léger, net sur tous les écrans, et ne gêne jamais les clics. */

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { activeFestive, FESTIVE_INFO, type Festive, type FestiveMode } from "@/lib/site/festive";

const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

/** Le décor à montrer. En mode « auto », calculé dans le navigateur (le site en cache reste juste d'un jour à l'autre). */
function useFestive(mode: FestiveMode | undefined) {
  const [f, setF] = useState<Festive | null>(() => (mode && mode !== "auto" ? activeFestive(mode, "") : null));
  useEffect(() => { setF(activeFestive(mode, parisToday())); }, [mode]);
  return f;
}

/** Hasard déterministe : même rendu côté serveur et navigateur. */
const rnd = (i: number, salt = 1) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- Petits dessins ---------- */

const FLAKE = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    {[0, 60, 120].map((r) => (
      <g key={r} transform={`rotate(${r} 12 12)`}>
        <path d="M12 2v20M12 5.5l-2.4-2.2M12 5.5l2.4-2.2M12 18.5l-2.4 2.2M12 18.5l2.4 2.2" />
      </g>
    ))}
  </svg>
);
const DOT = <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="currentColor" /></svg>;
const HEART = <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.8 8 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.5 2.7.9-1.5 2.4-2.7 4.5-2.7 3.6 0 5.8 3.5 4.2 7.4C19.5 16.4 12 21 12 21z" /></svg>;
const LEAF = (
  <svg viewBox="0 0 24 24">
    <path fill="currentColor" d="M12 1.5c1 2.4 2.6 3.4 4.6 3-.3 1.8.3 3 2 3.8-1.4 1-1.8 2.3-1 4 -1.9-.2-3.1.5-3.6 2.2L12.8 13v9.5h-1.6V13l-1.2 1.5c-.5-1.7-1.7-2.4-3.6-2.2.8-1.7.4-3-1-4 1.7-.8 2.3-2 2-3.8 2 .4 3.6-.6 4.6-3z" />
  </svg>
);
const BLOSSOM = (
  <svg viewBox="0 0 24 24">
    {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="12" cy="6.4" rx="3.6" ry="5" fill="currentColor" transform={`rotate(${r} 12 12)`} />)}
    <circle cx="12" cy="12" r="2.2" fill="#f7d774" />
  </svg>
);
const PETAL = <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5c4.2 3.6 5.6 9.4 0 19-5.6-9.6-4.2-15.4 0-19z" /></svg>;
const SPARK = <svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 1.5l1.9 8.6 8.6 1.9-8.6 1.9L12 22.5l-1.9-8.6L1.5 12l8.6-1.9z" /></svg>;
const CONFETTI = <svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="1.5" fill="currentColor" /></svg>;
const BAT_PATH = "M12 8.6c-.9 0-1.4.4-1.7 1C8 7.4 4.6 6.7 1 7.4c1.7 1.1 2.3 2.6 2.2 4.2 1.2-.7 2.6-.6 3.6.4.8-.8 2-.8 2.8.2.4.6 1 1.4 2.4 2.4 1.4-1 2-1.8 2.4-2.4.8-1 2-1 2.8-.2 1-1 2.4-1.1 3.6-.4-.1-1.6.5-3.1 2.2-4.2-3.6-.7-7 0-9.3 2.2-.3-.6-.8-1-1.7-1zM10.7 9.2l.2-1.6.8 1.1zM13.3 9.2l-.2-1.6-.8 1.1z";
const BAT = <svg viewBox="0 0 24 24" className="fx-flap"><path fill="currentColor" d={BAT_PATH} /></svg>;

type Kind = { shape: ReactNode; colors: string[]; size: [number, number]; how: "fall" | "rise" | "fly" | "flutter"; spin?: boolean };

const RAIN: Record<Festive, { count: number; kinds: Kind[] }> = {
  noel: { count: 26, kinds: [
    { shape: DOT, colors: ["var(--fx-snow)"], size: [4, 9], how: "fall" },
    { shape: DOT, colors: ["var(--fx-snow)"], size: [3, 6], how: "fall" },
    { shape: FLAKE, colors: ["var(--fx-snow)"], size: [12, 20], how: "fall", spin: true },
  ] },
  "nouvel-an": { count: 22, kinds: [
    { shape: CONFETTI, colors: ["#e8c46a", "#f3dfa2", "#c9a24a", "#ffffff"], size: [6, 11], how: "flutter", spin: true },
    { shape: SPARK, colors: ["#f1d27a", "#fff3c4"], size: [8, 15], how: "fall", spin: true },
  ] },
  "saint-valentin": { count: 14, kinds: [
    { shape: HEART, colors: ["#e0435a", "#f07a8c", "#c2183a", "#f6b3bf"], size: [10, 22], how: "rise" },
  ] },
  paques: { count: 16, kinds: [
    { shape: BLOSSOM, colors: ["#f2a5c0", "#f7c6d4", "#e98aa6"], size: [12, 18], how: "flutter", spin: true },
    { shape: PETAL, colors: ["#f4b6c9", "#f9d3df"], size: [8, 12], how: "flutter", spin: true },
  ] },
  "fete-des-meres": { count: 16, kinds: [
    { shape: PETAL, colors: ["#f08aa6", "#f7c0cf", "#e9567c", "#fde2ea"], size: [9, 15], how: "flutter", spin: true },
    { shape: HEART, colors: ["#f08aa6"], size: [8, 12], how: "rise" },
  ] },
  "14-juillet": { count: 18, kinds: [
    { shape: CONFETTI, colors: ["#1f4fd1", "#ffffff", "#e0293b"], size: [6, 11], how: "flutter", spin: true },
  ] },
  halloween: { count: 14, kinds: [
    { shape: LEAF, colors: ["#d9641e", "#b8441a", "#e89a2c", "#7c2d12"], size: [12, 20], how: "flutter", spin: true },
    { shape: BAT, colors: ["var(--fx-bat)"], size: [26, 40], how: "fly" },
  ] },
};

/** Pluie de petits éléments sur toute la page (neige, confettis, cœurs, feuilles, chauves-souris…). */
export function FestiveRain({ mode }: { mode?: FestiveMode }) {
  const f = useFestive(mode);
  if (!f) return null;
  return <RainDrops f={f} />;
}

function RainDrops({ f, hero = false }: { f: Festive; hero?: boolean }) {
  const { count, kinds } = RAIN[f];
  return (
    <div className={`fx-rain ${hero ? "fx-rain-hero" : ""} fx-${f}`} aria-hidden>
      {!hero && <style>{FX_CSS}</style>}
      {Array.from({ length: count }, (_, i) => {
        const k = kinds[i % kinds.length];
        const size = `${(k.size[0] + rnd(i, 2) * (k.size[1] - k.size[0])).toFixed(1)}px`;
        const dur = k.how === "fly" ? 14 + rnd(i, 3) * 10 : k.how === "rise" ? 11 + rnd(i, 3) * 8 : 9 + rnd(i, 3) * 9;
        const style = {
          left: k.how === "fly" ? "0" : `${(rnd(i, 1) * 100).toFixed(2)}%`,
          top: k.how === "fly" ? `${(8 + rnd(i, 5) * 50).toFixed(1)}%` : undefined,
          width: size, height: size,
          color: k.colors[i % k.colors.length],
          opacity: k.how === "fly" ? 0.9 : Number((0.55 + rnd(i, 4) * 0.4).toFixed(2)),
          animationDuration: `${dur.toFixed(1)}s`,
          animationDelay: `-${(rnd(i, 6) * dur).toFixed(1)}s`,
          "--dx": `${((rnd(i, 7) - 0.5) * 90).toFixed(0)}px`,
          "--rot": `${k.spin ? Math.round((rnd(i, 8) - 0.5) * 720) : 0}deg`,
        } as CSSProperties;
        return <i key={i} className={`fx-p fx-${k.how}`} style={style}>{k.shape}</i>;
      })}
    </div>
  );
}

/* ---------- Décor du haut de page ---------- */

function Garland({ kind }: { kind: "lights" | "hearts" | "flags" | "flowers" | "eggs" }) {
  const n = 15;
  // Une guirlande qui pend en trois festons sur la largeur.
  const sag = (x: number) => 4 + 26 * Math.abs(Math.sin((x / 100) * Math.PI * 3));
  const pts = Array.from({ length: n }, (_, i) => { const x = ((i + 0.5) / n) * 100; return { x, y: sag(x) }; });
  return (
    <div className={`fx-garland fx-g-${kind}`}>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="fx-wire">
        <path d={`M0 4 ${Array.from({ length: 61 }, (_, i) => `L${(i * 100) / 60} ${sag((i * 100) / 60).toFixed(2)}`).join(" ")}`} fill="none" stroke="currentColor" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
      </svg>
      {pts.map((p, i) => (
        <span key={i} className="fx-bulb" style={{ left: `${p.x.toFixed(2)}%`, top: `${((p.y / 40) * 100).toFixed(2)}%`, animationDelay: `${(rnd(i, 9) * 2.4).toFixed(2)}s` } as CSSProperties} data-c={i % 4}>
          {kind === "hearts" ? HEART : kind === "flowers" ? (i % 2 ? PETAL : BLOSSOM) : kind === "eggs" ? <svg viewBox="0 0 24 30"><path d="M12 1C6 1 2 10 2 17c0 7 4.5 12 10 12s10-5 10-12C22 10 18 1 12 1z" fill="currentColor" /><path d="M2.6 14h18.8v2.6H2.6z" fill="#fff" opacity=".7" /></svg> : kind === "flags" ? <svg viewBox="0 0 24 24"><path d="M3 0h18L12 22z" fill="currentColor" /></svg> : <i />}
        </span>
      ))}
    </div>
  );
}

const SLEIGH = (
  <svg viewBox="0 0 220 60" className="fx-sleigh">
    <g fill="currentColor">
      {/* Rennes */}
      {[0, 46].map((dx) => (
        <g key={dx} transform={`translate(${dx} ${dx ? -4 : 0})`}>
          <path d="M14 30c4-4 14-5 22-3 3 1 5 0 7-2l3-4 2 1-1 5c-1 3-3 5-6 6l1 6c-1 1-2 1-3 0l-2-5c-5 1-10 1-14-1l-6 6c-1 1-3 0-3-1l5-6c-3 0-6-1-7-3l-4 1 1-2z" />
          <path d="M45 21c-1-3 0-6 2-8M47 15l3-2M46 18l-4-3M48 13l1-4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* Rênes */}
      <path d="M93 24 C 110 30, 120 30, 138 30" stroke="currentColor" strokeWidth="1" fill="none" />
      {/* Traîneau + Père Noël */}
      <path d="M136 28h44c4 0 7-4 7-9l3-1c1 9-3 17-11 17h-38c-4 0-6-3-5-7z" />
      <path d="M134 41h52c6 0 9-4 10-8l2 1c-1 6-6 10-12 10h-52z" />
      <path d="M142 35l-2 6M176 35l2 6" stroke="currentColor" strokeWidth="2" />
      <circle cx="160" cy="20" r="7.5" />
      <path d="M154 15c2-8 10-10 15-6l6 4-3 2-4-2c-4-2-10 0-14 2z" />
      <circle cx="176" cy="15" r="2.4" />
      <path d="M168 26c6-1 10 1 12 3h-14z" />
    </g>
  </svg>
);

function Pumpkin({ s = 1, x, flip = false }: { s?: number; x: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 80 70" className="fx-pumpkin" style={{ right: x, width: 80 * s, height: 70 * s, transform: flip ? "scaleX(-1)" : undefined }}>
      <path d="M40 14c-3-6-1-11 4-13l2 3c-3 1-4 5-3 9z" fill="#3f5b2a" />
      <ellipse cx="22" cy="42" rx="18" ry="24" fill="#c2551a" />
      <ellipse cx="58" cy="42" rx="18" ry="24" fill="#c2551a" />
      <ellipse cx="40" cy="42" rx="20" ry="26" fill="#e07020" />
      <ellipse cx="30" cy="42" rx="10" ry="25" fill="#d8631c" opacity=".7" />
      <ellipse cx="50" cy="42" rx="10" ry="25" fill="#d8631c" opacity=".7" />
      <g className="fx-glow" fill="#ffd25e">
        <path d="M24 36l7-7 6 7z" />
        <path d="M43 36l6-7 7 7z" />
        <path d="M22 48c6 6 30 6 36 0l-3 8-5-3-4 4-5-4-5 4-4-4-5 3z" />
      </g>
    </svg>
  );
}


const EGG_PATTERNS = [
  { base: "#f6c5d2", a: "#e98aa6", kind: "zig" },
  { base: "#cfe6f7", a: "#6fa8d6", kind: "dots" },
  { base: "#f8e3a3", a: "#e3a93a", kind: "band" },
  { base: "#d6ecc8", a: "#7fb069", kind: "dots" },
];
function Egg({ i, x, s = 1, tilt = 0 }: { i: number; x: string; s?: number; tilt?: number }) {
  const p = EGG_PATTERNS[i % EGG_PATTERNS.length];
  const id = `fx-egg-${i}`;
  return (
    <svg viewBox="0 0 40 50" className="fx-egg" style={{ right: x, width: 40 * s, height: 50 * s, transform: `rotate(${tilt}deg)` }}>
      <defs><clipPath id={id}><path d="M20 2C9 2 2 18 2 30c0 11 8 18 18 18s18-7 18-18C38 18 31 2 20 2z" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <rect width="40" height="50" fill={p.base} />
        {p.kind === "zig" && <path d="M0 26l5-5 5 5 5-5 5 5 5-5 5 5 5-5 5 5v4l-5-5-5 5-5-5-5 5-5-5-5 5-5-5-5 5z" fill={p.a} />}
        {p.kind === "band" && <><rect y="20" width="40" height="5" fill={p.a} /><rect y="30" width="40" height="2" fill={p.a} /></>}
        {p.kind === "dots" && [8, 20, 32, 14, 26].map((cx, k) => <circle key={k} cx={cx} cy={k < 3 ? 22 : 33} r="2.4" fill={p.a} />)}
        <ellipse cx="13" cy="15" rx="4" ry="7" fill="#fff" opacity=".35" />
      </g>
    </svg>
  );
}

const BUNNY = (
  <svg viewBox="0 0 90 110" className="fx-bunny">
    <path fill="currentColor" d="M38 4c5-2 8 6 8 16 0 8-1 14-3 20 2-1 5-1 7 0 0-8 2-18 7-24 4-4 9-1 8 6-1 7-5 14-10 20 6 3 10 9 10 16 0 6-2 10-6 13 10 4 17 14 17 25 0 8-6 13-14 13H35c-4 0-6-3-4-6 2-2 5-2 7-2-6-4-10-12-10-21 0-10 5-18 12-22-4-3-6-8-6-13 0-5 2-9 5-12-3-8-5-17-4-24 0-4 1-8 3-9z M78 92a7 7 0 1 1 0 .1z" />
  </svg>
);

function Firework({ x, y, c, d, s = 1 }: { x: string; y: string; c: string; d: number; s?: number }) {
  return (
    <span className="fx-fw" style={{ left: x, top: y, color: c, animationDelay: `${d}s`, "--s": s } as CSSProperties}>
      {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ transform: `rotate(${(i * 360) / 14}deg)` }} />)}
    </span>
  );
}

/** Décor de l'accroche (en haut du site) : lune, traîneau, citrouilles, œufs, guirlande… + un mot de fête. */
export function FestiveScene({ mode, lang = "fr", photo = false, rain = false, small = false }: { mode?: FestiveMode; lang?: string; photo?: boolean; rain?: boolean; small?: boolean }) {
  const f = useFestive(mode);
  if (!f) return null;
  const hello = FESTIVE_INFO[f].hello[lang] ?? FESTIVE_INFO[f].hello.en;
  const now = new Date();
  const year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
  return (
    <div className={`fx-scene fx-${f} ${photo ? "fx-on-photo" : ""} ${small ? "fx-small" : ""}`} aria-hidden>
      <style>{FX_CSS}</style>
      {f === "halloween" && <div className="fx-dusk" />}
      <HeroLand f={f} small={small} />
      {rain && <RainDrops f={f} hero />}
      {f === "noel" && <Garland kind="lights" />}
      {f === "saint-valentin" && <Garland kind="hearts" />}
      {f === "fete-des-meres" && <Garland kind="flowers" />}
      {f === "paques" && <Garland kind="eggs" />}
      {f === "14-juillet" && <Garland kind="flags" />}

      {f === "halloween" && (
        <span className="fx-spider"><i /><svg viewBox="0 0 24 24"><g stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round"><path d="M9 11 4 7M9 13l-6 0M9 15l-5 4M10 16l-3 6M15 11l5-4M15 13h6M15 15l5 4M14 16l3 6" /></g><ellipse cx="12" cy="13.5" rx="3.6" ry="4.4" fill="currentColor" /><circle cx="12" cy="8.6" r="2.4" fill="currentColor" /></svg></span>
      )}
      {f === "paques" && (
        <span className="fx-butterfly"><svg viewBox="0 0 24 24"><g className="fx-wing"><path d="M12 12C8 4 2 4 2 9c0 4 5 5 10 3zM12 12c-4 2-8 6-5 8 3 2 5-3 5-8z" fill="#f2a5c0" /><path d="M12 12c4-8 10-8 10-3 0 4-5 5-10 3zM12 12c4 2 8 6 5 8-3 2-5-3-5-8z" fill="#f2a5c0" /></g><rect x="11.4" y="7" width="1.2" height="11" rx=".6" fill="#5b3a24" /></svg></span>
      )}
      {!small && <p className="fx-hello"><span>{hello}{f === "nouvel-an" ? ` ${year}` : ""}</span></p>}
    </div>
  );
}

/* ---------- Fond de toute la page (vraiment en arrière-plan) ---------- */

const P = {
  flake: '<g fill="none" stroke="#000" stroke-width="1.4" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M12 5.5 9.6 3.3M12 5.5l2.4-2.2M12 18.5l-2.4 2.2M12 18.5l2.4 2.2"/></g>',
  star: '<path d="M12 1.5l1.9 8.6 8.6 1.9-8.6 1.9L12 22.5l-1.9-8.6L1.5 12l8.6-1.9z"/>',
  heart: '<path d="M12 21s-7.5-4.6-9.6-9.1C.8 8 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.5 2.7.9-1.5 2.4-2.7 4.5-2.7 3.6 0 5.8 3.5 4.2 7.4C19.5 16.4 12 21 12 21z"/>',
  bat: `<path d="${BAT_PATH}"/>`,
  pumpkin: '<path d="M12 5c-.6-1.6 0-3 1.4-3.6l.6.9c-1 .4-1.3 1.4-1 2.7zM6.5 6.5C3 6.5 1.5 10 1.5 13.5S3.5 21 7 21c1.8 0 3-.8 5-.8s3.2.8 5 .8c3.5 0 5.5-4 5.5-7.5S21 6.5 17.5 6.5c-1.8 0-3.6.6-5.5.6s-3.7-.6-5.5-.6z"/>',
  egg: '<path d="M12 2C7.5 2 4 9.5 4 15c0 4.4 3.6 7 8 7s8-2.6 8-7c0-5.5-3.5-13-8-13z"/>',
  flower: '<g>' + [0, 72, 144, 216, 288].map((r) => `<ellipse cx="12" cy="6.6" rx="3.4" ry="4.8" transform="rotate(${r} 12 12)"/>`).join("") + '</g>',
  tree: '<path d="M12 1 18 10h-3l5 7h-3.5l4.5 6H3l4.5-6H4l5-7H6z"/>',
};
const TILE: Record<Festive, [keyof typeof P, number, number, number, number][]> = {
  // [motif, x, y, taille, rotation] dans une tuile de 220 × 220
  noel: [["flake", 18, 22, 26, 0], ["star", 120, 40, 14, 0], ["tree", 160, 120, 30, 0], ["flake", 70, 140, 18, 20], ["star", 30, 190, 10, 0], ["flake", 180, 200, 14, 10]],
  "nouvel-an": [["star", 20, 26, 22, 0], ["star", 130, 60, 12, 20], ["star", 80, 150, 18, 0], ["star", 185, 170, 10, 0], ["star", 40, 200, 8, 0]],
  "saint-valentin": [["heart", 20, 24, 26, -12], ["heart", 140, 70, 16, 10], ["heart", 70, 150, 20, 6], ["heart", 185, 185, 12, -8]],
  paques: [["egg", 22, 22, 26, -14], ["flower", 140, 60, 20, 0], ["egg", 80, 150, 20, 12], ["flower", 180, 180, 14, 20], ["flower", 30, 190, 10, 0]],
  "fete-des-meres": [["flower", 20, 22, 26, 0], ["heart", 140, 70, 14, 8], ["flower", 80, 150, 20, 30], ["flower", 185, 180, 12, 0]],
  "14-juillet": [["star", 20, 26, 22, 0], ["star", 130, 70, 14, 0], ["star", 80, 160, 18, 20], ["star", 185, 185, 10, 0]],
  halloween: [["bat", 16, 20, 34, -8], ["pumpkin", 140, 70, 22, 0], ["bat", 70, 150, 22, 12], ["star", 190, 190, 10, 0], ["pumpkin", 20, 190, 14, -6]],
};
function tileUrl(f: Festive) {
  const items = TILE[f].map(([k, x, y, sz, r]) => `<g transform="translate(${x} ${y}) rotate(${r} ${sz / 2} ${sz / 2}) scale(${sz / 24})">${P[k]}</g>`).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">${items}</svg>`)}")`;
}

function Fir({ x, s, snow = true }: { x: number; s: number; snow?: boolean }) {
  return (
    <g transform={`translate(${x} ${200 - 90 * s}) scale(${s})`}>
      <rect x="27" y="74" width="6" height="16" fill="#4a2f1d" />
      <path d="M30 2 46 28H38L52 50H42L58 76H2L18 50H8L22 28H14z" fill="#1d4a37" />
      {snow && <path d="M30 2 38 15c-3 2-6-1-8 1-2-2-5 1-8-1zM22 28h16c-2 3-5 0-8 2-3-2-6 1-8-2zM18 50h24c-3 3-7 0-12 2-5-2-9 1-12-2zM8 76h44c-4 3-9 0-14 2-5-2-10 1-14-1-5 1-10 2-16-1z" fill="#fff" />}
    </g>
  );
}

/** Le paysage du bas de l'écran (1440 × 200), qui reste derrière le contenu pendant qu'on fait défiler. */
function Ground({ f }: { f: Festive }) {
  if (f === "noel") return (
    <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" className="fx-land">
      <path d="M0 120C200 80 380 100 560 128S960 90 1160 104 1380 130 1440 118V200H0z" fill="var(--fx-hill2)" />
      {[[30, 0.9], [110, 1.25], [190, 0.7], [1180, 0.75], [1250, 1.3], [1340, 0.95]].map(([x, sc]) => <Fir key={x} x={x} s={sc} />)}
      <g transform="translate(1040 112)">
        <path d="M0 40 40 6l40 34v48H0z" fill="#6b3d2a" /><path d="M-8 42 40 0l48 42" fill="none" stroke="#fff" strokeWidth="8" strokeLinejoin="round" />
        <rect x="16" y="52" width="16" height="16" fill="#ffd36b" className="fx-window" /><rect x="48" y="52" width="16" height="16" fill="#ffd36b" className="fx-window" />
        <rect x="58" y="4" width="10" height="22" fill="#5a3324" /><path d="M56 4h14" stroke="#fff" strokeWidth="5" />
      </g>
      <path d="M0 160C240 130 420 150 720 166S1200 140 1440 158V200H0z" fill="var(--fx-hill1)" />
    </svg>
  );
  if (f === "halloween") return (
    <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" className="fx-land">
      <path d="M0 130C220 96 420 120 640 140S1060 100 1260 118 1400 136 1440 128V200H0z" fill="#3b1f4a" />
      {[[300, 132], [360, 138], [960, 128], [1020, 134]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y + 40}v-28a14 14 0 0 1 28 0v28z`} fill="#3d2448" />
      ))}
      <path d="M0 158C260 136 520 150 760 170S1220 144 1440 160V200H0z" fill="#1e0f26" />
      <g transform="translate(0 0)" fill="#140a1a">
        <path d="M60 200c4-30 4-60-2-86-9-5-22-8-34-22-6 2-14 1-20-4 8 1 14-1 18-6-10-12-12-26-6-40 0 12 4 22 12 30 1-8 4-15 10-20-3 9-3 18 0 26 8 9 16 12 24 14 0-18-4-34-14-48 7 3 13 9 17 17 2-14 0-28-6-40 10 10 15 24 14 40 4-10 12-18 22-22-8 8-13 18-14 30 2 12 1 24-4 36 10-4 20-12 26-22-1 8-4 16-10 22 10 1 20-2 28-8-7 9-17 15-28 16-6 2-12 4-17 8-5 26-4 54 2 80z" transform="translate(40 -40) scale(1.2)" />
      </g>
    </svg>
  );
  if (f === "paques" || f === "fete-des-meres") {
    const flowers = f === "paques" ? ["#f2a5c0", "#f1cf6e", "#8cc0e6", "#ffffff"] : ["#e9567c", "#f08aa6", "#f7c0cf", "#ffffff"];
    return (
      <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" className="fx-land">
        <path d="M0 130C240 100 460 120 720 138S1180 104 1440 124V200H0z" fill="#a9d38b" />
        <path d="M0 162C260 140 520 152 760 170S1200 146 1440 160V200H0z" fill="#86bd67" />
        {Array.from({ length: 26 }, (_, i) => {
          const x = 20 + i * 55 + rnd(i, 11) * 30, y = 150 + rnd(i, 12) * 34, c = flowers[i % flowers.length];
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <path d="M0 0v22" stroke="#5f9a48" strokeWidth="2" />
              {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="0" cy="-5" rx="3.6" ry="5" fill={c} transform={`rotate(${r})`} />)}
              <circle r="2.4" fill="#f4c542" />
            </g>
          );
        })}
      </svg>
    );
  }
  if (f === "14-juillet" || f === "nouvel-an") {
    const lit = f === "nouvel-an" ? "#f3d27a" : "#ffe9a8";
    return (
      <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" className="fx-land">
        <g fill="var(--fx-city)">
          {Array.from({ length: 30 }, (_, i) => {
            const w = 34 + rnd(i, 13) * 40, h = 40 + rnd(i, 14) * 70, x = i * 49;
            return <rect key={i} x={x.toFixed(1)} y={(200 - h).toFixed(1)} width={w.toFixed(1)} height={h.toFixed(1)} />;
          })}
          {f === "14-juillet" && <path d="M1060 200l34-120 6-60 3-14 3 14 6 60 34 120h-22l-14-44h-14l-14 44z M1088 120h30v8h-30z" />}
        </g>
        <g fill={lit} className="fx-windows">
          {Array.from({ length: 60 }, (_, i) => <rect key={i} x={(rnd(i, 15) * 1440).toFixed(0)} y={(150 + rnd(i, 16) * 44).toFixed(0)} width="4" height="5" />)}
        </g>
      </svg>
    );
  }
  return null;
}

/** Lune et paysage du bas : dans l'accroche (en haut), pour ne jamais passer sur les textes du reste du site. */
function HeroLand({ f, small = false }: { f: Festive; small?: boolean }) {
  return (
    <>
      {!small && (f === "noel" || f === "halloween") && (
        <div className="fx-moon-wrap">
          <span className="fx-moon" />
          {f === "halloween" && [0, 1, 2].map((i) => <span key={i} className={`fx-orbit fx-orbit-${i}`}>{BAT}</span>)}
        </div>
      )}
      {!small && (f === "nouvel-an" || f === "14-juillet") && (
        <div className="fx-sky-fw">
          {(f === "nouvel-an" ? ["#f1d27a", "#fff3c4", "#e8c46a", "#f3dfa2"] : ["#2b5bea", "#e0293b", "#f4f4f4", "#2b5bea"]).map((c, i) => (
            <Firework key={i} x={["14%", "84%", "62%", "34%"][i]} y={["24%", "20%", "42%", "48%"][i]} c={c} d={i * 0.9} s={1.5 - i * 0.2} />
          ))}
        </div>
      )}
      <div className="fx-bottom">
        <Ground f={f} />
        {f === "halloween" && (
          <>
            <span className="fx-fog" />
            <div className="fx-props">
              <Pumpkin x="8px" s={1.3} />
              <Pumpkin x="110px" s={0.9} flip />
              <Pumpkin x="184px" s={0.65} />
            </div>
          </>
        )}
        {f === "noel" && (
          <svg viewBox="0 0 200 200" className="fx-props fx-firs">
            <Fir x={8} s={1.15} /><Fir x={78} s={0.85} /><Fir x={128} s={0.62} />
          </svg>
        )}
        {f === "paques" && (
          <>
            <span className="fx-bunny-wrap">{BUNNY}</span>
            <div className="fx-props">
              <Egg i={0} x="4px" s={1.4} tilt={-8} />
              <Egg i={1} x="58px" s={1.1} tilt={10} />
              <Egg i={2} x="104px" s={0.95} tilt={-4} />
              <Egg i={3} x="146px" s={0.8} tilt={14} />
            </div>
          </>
        )}
      </div>
    </>
  );
}

/** Fond de toute la page : motifs sur toute la hauteur du site + lumière, traîneau, cœurs qui restent à l'écran. */
export function FestiveBackdrop({ mode }: { mode?: FestiveMode }) {
  const f = useFestive(mode);
  if (!f) return null;
  return (
    <>
      <div className={`fx-tile-all fx-${f}`} aria-hidden>
        <div className="fx-tile" style={{ WebkitMaskImage: tileUrl(f), maskImage: tileUrl(f) }} />
      </div>
      <div className={`fx-back fx-${f}`} aria-hidden>
        <style>{FX_CSS}</style>
        <div className="fx-wash" />
        {f === "noel" && <div className="fx-sky-sleigh">{SLEIGH}</div>}
        {f === "saint-valentin" && (
          <div className="fx-bokeh">{[0, 1, 2, 3, 4].map((i) => <span key={i}>{HEART}</span>)}</div>
        )}
      </div>
    </>
  );
}

const FX_CSS = `
.fx-rain{position:sticky;top:0;height:100vh;margin-bottom:-100vh;z-index:25;pointer-events:none;overflow:hidden}
.fx-photo-frame{position:relative;margin-top:40px;border-radius:var(--radius);overflow:hidden;isolation:isolate}
.site .fx-photo-frame .s-about-img{margin-top:0;display:block}
.fx-gallery{position:relative;isolation:isolate}
.fx-small .fx-bottom{height:clamp(44px,6cqi,84px)}
.fx-small .fx-bottom .fx-props{scale:.5;transform-origin:100% 100%}
.fx-small .fx-bottom .fx-bunny-wrap{width:40px}
.fx-small .fx-garland{height:44px}
.fx-small .fx-spider{display:none}
.fx-gallery .fx-garland{top:-8px}
.fx-rain.fx-rain-hero{position:absolute;inset:0;height:auto;margin:0;z-index:3}
.fx-tile-all{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.site.is-dark{--fx-snow:#ffffff;--fx-bat:#050307}
.site.is-dark .fx-halloween .fx-fly,.site.is-dark .fx-orbit,.site.is-dark .fx-spider,.site.is-dark .fx-tree-wrap{filter:drop-shadow(0 0 2px rgba(255,150,60,.75)) drop-shadow(0 0 10px rgba(240,110,30,.35))}
.site.is-light{--fx-snow:#c3d3e2;--fx-bat:#24182c}
.site.is-light .fx-noel .fx-p{filter:drop-shadow(0 0 1px rgba(40,60,90,.35))}
.fx-p{position:absolute;top:0;display:block;will-change:transform}
.fx-p svg{width:100%;height:100%;display:block}
.fx-fall{animation:fx-fall linear infinite}
.fx-flutter{animation:fx-flutter linear infinite}
.fx-rise{top:auto;bottom:0;animation:fx-rise ease-in infinite}
.fx-fly{animation:fx-fly linear infinite}
@keyframes fx-fall{from{transform:translate3d(0,-6vh,0) rotate(0)}to{transform:translate3d(var(--dx),104vh,0) rotate(var(--rot))}}
@keyframes fx-flutter{0%{transform:translate3d(0,-6vh,0) rotate(0)}25%{transform:translate3d(calc(var(--dx) * -.6),22vh,0) rotate(calc(var(--rot) * .25))}50%{transform:translate3d(var(--dx),50vh,0) rotate(calc(var(--rot) * .5))}75%{transform:translate3d(calc(var(--dx) * -.4),78vh,0) rotate(calc(var(--rot) * .75))}100%{transform:translate3d(var(--dx),104vh,0) rotate(var(--rot))}}
@keyframes fx-rise{0%{transform:translate3d(0,6vh,0) scale(.7);opacity:0}12%{opacity:.85}100%{transform:translate3d(var(--dx),-100vh,0) scale(1.05);opacity:0}}
@keyframes fx-fly{0%{transform:translate3d(-12cqi,0,0)}50%{transform:translate3d(50cqi,-6vh,0)}100%{transform:translate3d(112cqi,3vh,0)}}
.fx-flap{animation:fx-flap .32s ease-in-out infinite alternate;transform-origin:50% 55%}
@keyframes fx-flap{from{transform:scaleY(1)}to{transform:scaleY(.35)}}

.s-hero,.s-hero-photo{isolation:isolate}
.s-hero>.s-wrap,.s-hero-photo>.s-hero-photo-inner{position:relative;z-index:2}
.fx-scene{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
.fx-scene svg{display:block}
.fx-hello{position:absolute;right:var(--pad);top:22px;margin:0;z-index:3}
.fx-on-photo .fx-hello{top:96px}
.fx-hello span{display:inline-flex;align-items:center;gap:10px;font-family:var(--display),serif;font-style:italic;font-size:clamp(14px,1.6cqi,17px);letter-spacing:.01em;padding:7px 16px;border-radius:999px;background:color-mix(in srgb,var(--bg) 72%,transparent);color:var(--ink);border:1px solid color-mix(in srgb,var(--fx-accent,var(--accent)) 45%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:fx-in 1s .4s both}
.fx-hello span::before,.fx-hello span::after{content:"";width:5px;height:5px;transform:rotate(45deg);background:var(--fx-accent,var(--accent))}
.fx-on-photo .fx-hello span{background:rgba(0,0,0,.35);color:#fff;border-color:rgba(255,255,255,.35)}
@keyframes fx-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.fx-noel{--fx-accent:#c8323c}.fx-halloween{--fx-accent:#e07020}.fx-paques{--fx-accent:#e98aa6}.fx-saint-valentin{--fx-accent:#e0435a}.fx-fete-des-meres{--fx-accent:#e9567c}.fx-nouvel-an{--fx-accent:#d4af37}.fx-14-juillet{--fx-accent:#2b5bea}
.fx-garland ~ .fx-hello{top:58px}
.fx-on-photo .fx-garland ~ .fx-hello{top:110px}

/* Guirlandes */
.fx-garland{position:absolute;left:0;right:0;top:0;height:58px;color:color-mix(in srgb,var(--ink) 45%,transparent)}
.fx-on-photo .fx-garland{top:74px;color:rgba(255,255,255,.55)}
.fx-wire{position:absolute;inset:0;width:100%;height:100%}
.fx-bulb{position:absolute;width:14px;height:14px;margin:-2px 0 0 -7px;display:block}
.fx-bulb svg{width:100%;height:100%}
.fx-g-lights .fx-bulb i{display:block;width:8px;height:12px;margin:2px auto 0;border-radius:50% 50% 45% 45%;background:currentColor;box-shadow:0 0 10px 2px currentColor;animation:fx-twinkle 2.4s ease-in-out infinite;animation-delay:inherit}
.fx-g-lights .fx-bulb{animation:none}
.fx-g-lights .fx-bulb[data-c="0"]{color:#ffcf5c}.fx-g-lights .fx-bulb[data-c="1"]{color:#ff6b5c}.fx-g-lights .fx-bulb[data-c="2"]{color:#7fd6a4}.fx-g-lights .fx-bulb[data-c="3"]{color:#ffe7a8}
.fx-g-lights .fx-bulb::before{content:"";position:absolute;left:5px;top:-1px;width:4px;height:4px;border-radius:1px;background:#3a3a3a}
@keyframes fx-twinkle{0%,100%{opacity:1}50%{opacity:.45;box-shadow:0 0 4px 0 currentColor}}
.fx-g-hearts .fx-bulb{width:16px;height:16px;margin-left:-8px;animation:fx-sway 3s ease-in-out infinite alternate;transform-origin:50% 0}
.fx-g-hearts .fx-bulb[data-c="0"],.fx-g-hearts .fx-bulb[data-c="2"]{color:#e0435a}.fx-g-hearts .fx-bulb[data-c="1"]{color:#f6b3bf}.fx-g-hearts .fx-bulb[data-c="3"]{color:#c2183a}
.fx-g-flowers .fx-bulb{width:16px;height:16px;margin-left:-8px;animation:fx-sway 3.4s ease-in-out infinite alternate;transform-origin:50% 0}
.fx-g-flowers .fx-bulb[data-c="0"]{color:#f08aa6}.fx-g-flowers .fx-bulb[data-c="1"]{color:#8fbf7a}.fx-g-flowers .fx-bulb[data-c="2"]{color:#f7c0cf}.fx-g-flowers .fx-bulb[data-c="3"]{color:#7aa866}
.fx-g-eggs .fx-bulb{width:14px;height:18px;margin:-1px 0 0 -7px;animation:fx-sway 3s ease-in-out infinite alternate;transform-origin:50% 0}
.fx-g-eggs .fx-bulb[data-c="0"]{color:#f2a5c0}.fx-g-eggs .fx-bulb[data-c="1"]{color:#8cc0e6}.fx-g-eggs .fx-bulb[data-c="2"]{color:#f1cf6e}.fx-g-eggs .fx-bulb[data-c="3"]{color:#9fcf86}
.fx-g-flags .fx-bulb{width:18px;height:20px;margin:-1px 0 0 -9px;animation:fx-sway 2.6s ease-in-out infinite alternate;transform-origin:50% 0}
.fx-g-flags .fx-bulb[data-c="0"],.fx-g-flags .fx-bulb[data-c="3"]{color:#1f4fd1}.fx-g-flags .fx-bulb[data-c="1"]{color:#f4f4f4}.fx-g-flags .fx-bulb[data-c="2"]{color:#e0293b}
@keyframes fx-sway{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}


/* Fond de toute la page */
.site.has-fx{isolation:isolate}
.site.has-fx .s-surface{background:color-mix(in srgb,var(--surface) 80%,transparent)}
.fx-back{position:sticky;top:0;height:100vh;margin-bottom:-100vh;z-index:-1;pointer-events:none;overflow:hidden}
.fx-wash,.fx-tile{position:absolute;inset:0}
.fx-tile{background:var(--fx-tile);opacity:var(--fx-tile-o,.16);-webkit-mask-size:220px;mask-size:220px;animation:fx-drift 60s linear infinite}
@keyframes fx-drift{from{-webkit-mask-position:0 0;mask-position:0 0}to{-webkit-mask-position:220px 440px;mask-position:220px 440px}}
.site.is-dark .fx-tile{--fx-tile-o:.2}
.fx-paques .fx-tile,.fx-fete-des-meres .fx-tile,.fx-saint-valentin .fx-tile{--fx-tile-o:.24}
.fx-noel{--fx-tile:#8fb0d0;--fx-hill1:#ffffff;--fx-hill2:#e6edf5}
.site.is-dark .fx-noel{--fx-tile:#ffffff;--fx-hill1:#eef3f9;--fx-hill2:#c9d6e5}
.fx-noel .fx-wash{background:radial-gradient(90% 60% at 80% 0%,rgba(120,160,220,.22),transparent 70%),linear-gradient(180deg,transparent 55%,rgba(150,180,220,.22))}
.fx-halloween{--fx-tile:#c2551a}
.site.is-dark .fx-halloween{--fx-tile:#f08a3c}
.fx-halloween .fx-wash{background:radial-gradient(70% 50% at 85% 8%,rgba(240,130,40,.3),transparent 70%),radial-gradient(120% 60% at 50% 110%,rgba(110,40,120,.38),transparent 70%)}
.fx-paques{--fx-tile:#e98aa6}
.fx-paques .fx-wash{background:radial-gradient(80% 50% at 15% 0%,rgba(250,200,220,.35),transparent 70%),radial-gradient(80% 50% at 90% 10%,rgba(190,225,250,.3),transparent 70%)}
.fx-fete-des-meres{--fx-tile:#e9567c}
.fx-fete-des-meres .fx-wash{background:radial-gradient(90% 60% at 50% 0%,rgba(245,170,195,.3),transparent 70%)}
.fx-saint-valentin{--fx-tile:#d63a55}
.fx-saint-valentin .fx-wash{background:radial-gradient(70% 55% at 20% 10%,rgba(230,70,100,.2),transparent 70%),radial-gradient(70% 55% at 85% 85%,rgba(230,70,100,.2),transparent 70%)}
.fx-nouvel-an{--fx-tile:#c9a24a;--fx-city:#1a1d2e}
.site.is-dark .fx-nouvel-an{--fx-tile:#f1d27a;--fx-city:#05060c}
.fx-nouvel-an .fx-wash{background:radial-gradient(100% 60% at 50% 0%,rgba(212,175,55,.2),transparent 70%)}
.fx-14-juillet{--fx-tile:#2b5bea;--fx-city:#1c2540}
.site.is-dark .fx-14-juillet{--fx-city:#05070f}
.fx-14-juillet .fx-wash{background:linear-gradient(90deg,rgba(43,91,234,.12),transparent 30%,transparent 70%,rgba(224,41,59,.12))}
.fx-moon-wrap{position:absolute;right:max(24px,6cqi);top:clamp(80px,9cqi,130px);width:clamp(100px,14cqi,190px);aspect-ratio:1}
.fx-on-photo .fx-moon-wrap{top:clamp(130px,13cqi,170px)}
.fx-moon{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 38% 36%,#fffdf3 0%,#f6efd6 55%,#e9dfbc 100%);box-shadow:0 0 80px 24px rgba(255,244,214,.3)}
.site.is-light .fx-noel .fx-moon{background:radial-gradient(circle at 38% 36%,#ffffff 0%,#eaf0f7 60%,#d5e0ec 100%);box-shadow:0 0 60px 14px rgba(170,195,225,.5)}
.fx-halloween .fx-moon{background:radial-gradient(circle at 40% 38%,#ffd27a 0%,#f39a3c 55%,#d4621c 100%);box-shadow:0 0 110px 34px rgba(240,130,40,.4)}
.fx-sky-sleigh{position:absolute;left:0;right:0;top:clamp(70px,11vh,120px);height:90px;opacity:.55}
.fx-sky-sleigh .fx-sleigh{position:absolute;left:0;top:0;width:clamp(220px,30cqi,380px);color:#16192b;animation:fx-fly-sleigh 22s linear infinite}
.site.is-dark .fx-sky-sleigh .fx-sleigh{color:#e9eef6;filter:drop-shadow(0 0 6px rgba(255,255,255,.3))}
@keyframes fx-fly-sleigh{0%{transform:translate(-40cqi,60px) rotate(-6deg)}55%{transform:translate(110cqi,-30px) rotate(-6deg)}100%{transform:translate(110cqi,-30px) rotate(-6deg)}}
.fx-sky-fw{position:absolute;inset:0 0 25% 0}
.fx-sky-fw .fx-fw i::after{animation-duration:4.2s}
.fx-bokeh span{position:absolute;color:#e0435a;opacity:.14;filter:blur(1px);animation:fx-float 12s ease-in-out infinite alternate}
.fx-bokeh span svg{width:100%;height:100%}
.fx-bokeh span:nth-child(1){left:-4%;top:8%;width:30cqi;max-width:340px;aspect-ratio:1}
.fx-bokeh span:nth-child(2){right:-6%;top:30%;width:26cqi;max-width:300px;aspect-ratio:1;animation-delay:-4s}
.fx-bokeh span:nth-child(3){left:30%;bottom:-8%;width:22cqi;max-width:260px;aspect-ratio:1;animation-delay:-7s;opacity:.1}
.fx-bokeh span:nth-child(4){right:24%;top:2%;width:10cqi;max-width:120px;aspect-ratio:1;opacity:.2}
.fx-bokeh span:nth-child(5){left:12%;bottom:24%;width:8cqi;max-width:90px;aspect-ratio:1;opacity:.22}
@keyframes fx-float{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-30px) rotate(6deg)}}
.fx-bottom{position:absolute;left:0;right:0;bottom:0;height:clamp(70px,11cqi,150px)}
.fx-land{position:absolute;inset:0;width:100%;height:100%}
.site.is-dark .fx-halloween .fx-land{filter:drop-shadow(0 -3px 14px rgba(240,120,40,.4))}
.fx-window{animation:fx-twinkle 4s ease-in-out infinite}
.fx-bottom .fx-props{bottom:6px;right:max(16px,4cqi)}
.fx-bottom .fx-firs{width:200px;height:200px;right:auto;left:max(8px,3cqi)}
.fx-bottom .fx-bunny-wrap{right:auto;left:max(16px,6cqi);bottom:10px;width:clamp(60px,8cqi,96px)}

/* Lune, traîneau, chauves-souris */
.fx-orbit{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;color:var(--fx-bat);animation:fx-orbit 9s linear infinite}
.fx-on-photo .fx-orbit{color:#0b0710}
.fx-orbit svg{width:100%;height:100%}
.fx-orbit-1{animation-duration:12s;animation-delay:-4s;width:24px;height:24px;margin:-12px}
.fx-orbit-2{animation-duration:15s;animation-delay:-9s;width:28px;height:28px;margin:-14px;animation-direction:reverse}
@keyframes fx-orbit{from{transform:rotate(0) translateX(clamp(60px,10cqi,120px)) rotate(0)}to{transform:rotate(360deg) translateX(clamp(60px,10cqi,120px)) rotate(-360deg)}}

/* Sols */
.fx-ground{position:absolute;left:0;right:0;bottom:0;height:clamp(26px,4cqi,46px)}
.fx-snowbank{background:radial-gradient(120% 140% at 15% 100%,#fff 60%,transparent 61%),radial-gradient(120% 160% at 70% 100%,#f4f7fb 58%,transparent 59%);opacity:.95}
.site.is-light .fx-snowbank{filter:drop-shadow(0 -2px 6px rgba(120,140,170,.25))}
.fx-grass{height:clamp(22px,3cqi,34px);background:radial-gradient(60% 120% at 20% 100%,#8fbf6a 60%,transparent 61%),radial-gradient(60% 140% at 70% 100%,#7aa866 58%,transparent 59%),linear-gradient(#8fbf6a,#8fbf6a) bottom/100% 30% no-repeat}
.fx-ground-dark{background:radial-gradient(70% 150% at 25% 100%,#120a16 60%,transparent 61%),radial-gradient(70% 170% at 80% 100%,#1b0f22 58%,transparent 59%);height:clamp(30px,4.6cqi,52px)}
.fx-dusk{position:absolute;inset:0;background:radial-gradient(120% 90% at 85% 10%,rgba(240,120,30,.18),transparent 55%),radial-gradient(90% 45% at 50% 100%,rgba(150,50,110,.35),transparent 70%),radial-gradient(60% 40% at 0% 100%,rgba(230,110,40,.22),transparent 70%)}
.site.is-light .fx-dusk{background:radial-gradient(120% 90% at 85% 10%,rgba(240,120,30,.14),transparent 55%),linear-gradient(180deg,rgba(60,20,70,0) 45%,rgba(60,20,70,.18) 100%)}
.fx-fog{position:absolute;left:-20%;right:-20%;bottom:0;height:90px;background:radial-gradient(40% 60% at 30% 70%,rgba(220,210,235,.28),transparent 70%),radial-gradient(40% 60% at 75% 80%,rgba(220,210,235,.22),transparent 70%);animation:fx-fog 18s ease-in-out infinite alternate}
@keyframes fx-fog{from{transform:translateX(-6%)}to{transform:translateX(6%)}}
.fx-props{position:absolute;right:var(--pad);bottom:clamp(8px,1.4cqi,16px);width:260px;height:160px;transform-origin:100% 100%}
.fx-pumpkin,.fx-fir,.fx-egg{position:absolute;bottom:0}
.fx-pumpkin .fx-glow{animation:fx-flicker 3s steps(1) infinite}
@keyframes fx-flicker{0%,100%{opacity:1}42%{opacity:.75}44%{opacity:1}71%{opacity:.85}}
.fx-tree-wrap{position:absolute;left:-30px;bottom:0;width:clamp(120px,17cqi,220px);color:#140b18;opacity:.92}
.site.is-light .fx-tree-wrap{color:#2a1a30;opacity:.8}
.fx-tree-wrap svg{width:100%;height:auto}
.fx-spider{position:absolute;left:clamp(30%,40cqi,52%);top:0;width:22px;color:var(--fx-bat);animation:fx-drop 6s ease-in-out infinite alternate}
.fx-on-photo .fx-spider{color:#0b0710}
.fx-spider i{display:block;width:1px;height:clamp(40px,8cqi,90px);margin:0 auto;background:currentColor;opacity:.6}
.fx-spider svg{width:22px;height:22px}
@keyframes fx-drop{from{transform:translateY(-12px)}to{transform:translateY(16px)}}
.fx-bunny-wrap{position:absolute;right:calc(var(--pad) + 176px);bottom:clamp(10px,1.6cqi,18px);width:clamp(48px,6cqi,70px);color:#efe6dc;filter:drop-shadow(0 2px 4px rgba(0,0,0,.18))}
.site.is-light .fx-bunny-wrap{color:#b99f86}
.fx-bunny-wrap svg{width:100%;height:auto}
.fx-butterfly{position:absolute;right:28%;top:38%;width:26px;height:26px;animation:fx-bfly 10s ease-in-out infinite alternate}
.fx-butterfly svg{width:100%;height:100%}
.fx-wing{transform-origin:12px 12px;animation:fx-wing .28s ease-in-out infinite alternate}
@keyframes fx-wing{from{transform:scaleX(1)}to{transform:scaleX(.3)}}
@keyframes fx-bfly{0%{transform:translate(0,0)}33%{transform:translate(-60px,-30px)}66%{transform:translate(-20px,24px)}100%{transform:translate(-90px,-10px)}}

/* Feux d'artifice */
.fx-fw{position:absolute;width:0;height:0}
.fx-fw i{position:absolute;left:0;top:0;width:2px;height:calc(44px * var(--s,1));margin-left:-1px;transform-origin:50% 0;animation:inherit}
.fx-fw i::after{content:"";position:absolute;left:0;bottom:0;width:2px;height:12px;border-radius:2px;background:currentColor;box-shadow:0 0 8px currentColor;animation:fx-burst 3.4s ease-out infinite;animation-delay:inherit}
.fx-fw{animation-duration:3.4s}
@keyframes fx-burst{0%{transform:translateY(-44px) scaleY(.2);opacity:0}8%{opacity:1}55%{transform:translateY(0) scaleY(1);opacity:.9}100%{transform:translateY(8px) scaleY(.4);opacity:0}}

/* Petits écrans : décor plus discret pour laisser le texte respirer. */
.site .s-hero:has(> .fx-scene){padding-top:calc(clamp(72px,12cqi,168px) + 40px)}
@container (max-width:640px){
  .fx-moon-wrap{width:56px;top:62px;right:var(--pad)}
  .fx-on-photo .fx-moon-wrap{top:124px}
  .fx-hero-fw .fx-fw:nth-of-type(n+3){display:none}
  .fx-orbit{scale:.7}
  .fx-hello,.fx-garland ~ .fx-hello{top:74px}
  .fx-on-photo .fx-hello,.fx-on-photo .fx-garland ~ .fx-hello{top:128px}
  .fx-bottom .fx-props{scale:.62;right:8px}
  .fx-bottom{height:64px}
  .fx-bottom .fx-props{bottom:2px}
  .fx-bottom .fx-bunny-wrap{width:40px;left:10px;bottom:6px}
  .fx-hello{left:var(--pad);right:auto}
  .fx-hello span{font-size:13px;padding:5px 12px}
  .fx-tile{-webkit-mask-size:170px;mask-size:170px}
}
@media (prefers-reduced-motion:reduce){.fx-rain{display:none}.fx-scene *,.fx-back *{animation:none!important}}
`;
