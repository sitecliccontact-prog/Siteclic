"use client";

import { useEffect, useRef, useState } from "react";

/* Animation de la page d'accueil : on voit un commerçant écrire une phrase,
   puis l'IA dessiner son site, le mettre en couleurs et le mettre en ligne.
   Trois commerces défilent une fois (boulangerie, restaurant, coiffeur), puis l'image se pose sur le dernier site.
   L'animation attend d'être visible à l'écran : sur téléphone, on ne la rate pas et elle n'use pas la batterie. */

type Scene = {
  prompt: string;
  url: string;
  name: string;
  kicker: string;
  title: string;
  bg: string;
  ink: string;
  soft: string;
  accent: string;
  accentInk: string;
  photo: string;
  thumbs: [string, string];
  items: [string, string][];
  info: string;
  cta: string;
};

const SCENES: Scene[] = [
  {
    prompt: "Ma boulangerie à Bandol, pain au levain, ouvert dès 6h",
    url: "maison-avelline",
    name: "Maison Avelline",
    kicker: "Boulangerie · Bandol",
    title: "Le pain du matin, cuit au feu de bois",
    bg: "#120e0b",
    ink: "#f6efe6",
    soft: "rgba(246,239,230,.55)",
    accent: "#e8b15e",
    accentInk: "#1a1208",
    photo:
      "radial-gradient(120% 80% at 70% 20%, rgba(255,214,150,.85), transparent 55%), radial-gradient(90% 70% at 20% 90%, #5a2d12, transparent 70%), linear-gradient(160deg, #c27a35, #3a1d0c 75%)",
    thumbs: [
      "radial-gradient(circle at 35% 35%, #f3c27c, #a55a22 60%, #3a1d0c)",
      "radial-gradient(circle at 60% 40%, #f7dcae, #c58a46 55%, #4a2610)",
    ],
    items: [
      ["Pain au levain", "3,20 €"],
      ["Croissant", "1,30 €"],
    ],
    info: "Tous les jours · 6h – 19h30",
    cta: "Commander pour demain",
  },
  {
    prompt: "Mon bistrot sur le port, cuisine du marché, réservation en ligne",
    url: "bistrot-lumen",
    name: "Bistrot Lumen",
    kicker: "Restaurant · Sanary",
    title: "Cuisine du marché, face au port",
    bg: "#0b1216",
    ink: "#eef4f3",
    soft: "rgba(238,244,243,.55)",
    accent: "#7fd3c4",
    accentInk: "#06201c",
    photo:
      "radial-gradient(90% 60% at 80% 15%, rgba(255,190,120,.75), transparent 55%), radial-gradient(100% 70% at 10% 100%, #0f3b44, transparent 70%), linear-gradient(170deg, #2d5560, #0a1a1f 80%)",
    thumbs: [
      "radial-gradient(circle at 40% 40%, #f1e4c8, #7a8a4a 55%, #1d2a12)",
      "radial-gradient(circle at 55% 45%, #f6d2b8, #b2563c 55%, #3a140c)",
    ],
    items: [
      ["Plat du jour", "16 €"],
      ["Tarte du moment", "7 €"],
    ],
    info: "Midi et soir · Fermé le lundi",
    cta: "Réserver une table",
  },
  {
    prompt: "Salon de coiffure à Sanary, coupes et couleurs, sur rendez-vous",
    url: "atelier-ondine",
    name: "Atelier Ondine",
    kicker: "Coiffure · Sanary",
    title: "La coupe qui vous ressemble",
    bg: "#f3f3f5",
    ink: "#141418",
    soft: "rgba(20,20,24,.55)",
    accent: "#141418",
    accentInk: "#ffffff",
    photo:
      "radial-gradient(80% 70% at 75% 25%, rgba(255,255,255,.9), transparent 55%), radial-gradient(90% 80% at 20% 90%, #b98f7c, transparent 70%), linear-gradient(150deg, #e7d2c8, #6f4c42 85%)",
    thumbs: [
      "radial-gradient(circle at 40% 35%, #fff, #d7b9ab 50%, #6f4c42)",
      "radial-gradient(circle at 55% 40%, #f1e1d6, #a77462 55%, #3c241c)",
    ],
    items: [
      ["Coupe & brushing", "38 €"],
      ["Couleur", "dès 55 €"],
    ],
    info: "Mardi au samedi · 9h – 19h",
    cta: "Prendre rendez-vous",
  },
];

type Phase = "type" | "build" | "design" | "live" | "out";

const STEPS: { key: Phase[]; n: string; t: string }[] = [
  { key: ["type"], n: "1", t: "Vous décrivez" },
  { key: ["build", "design"], n: "2", t: "L'IA crée" },
  { key: ["live", "out"], n: "3", t: "C'est en ligne" },
];

const CAPTION: Record<Phase, string> = {
  type: "Vous écrivez votre commerce, comme un message",
  build: "L'IA dessine votre page…",
  design: "… choisit les couleurs, écrit les textes",
  live: "Votre site est prêt",
  out: "Votre site est prêt",
};

export function HeroBuilder() {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("type");
  const [typed, setTyped] = useState(0);
  const [still, setStill] = useState(false);
  const [visible, setVisible] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  const s = SCENES[i];

  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      setPhase("live");
      setTyped(SCENES[0].prompt.length);
      return;
    }
    if (!visible || finished.current) return;
    const last = i === SCENES.length - 1;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const len = SCENES[i].prompt.length;
    setPhase("type");
    setTyped(0);
    const per = 1900 / len;
    for (let k = 1; k <= len; k++) timers.push(setTimeout(() => setTyped(k), 350 + k * per));
    timers.push(setTimeout(() => setPhase("build"), 2900));
    timers.push(setTimeout(() => setPhase("design"), 4500));
    timers.push(setTimeout(() => { setPhase("live"); if (last) finished.current = true; }, 6900));
    if (!last) {
      timers.push(setTimeout(() => setPhase("out"), 10200));
      timers.push(setTimeout(() => setI(i + 1), 10800));
    }
    return () => timers.forEach(clearTimeout);
  }, [i, visible]);

  const vars = {
    "--s-bg": s.bg,
    "--s-ink": s.ink,
    "--s-soft": s.soft,
    "--s-acc": s.accent,
    "--s-acc-ink": s.accentInk,
  } as React.CSSProperties;

  return (
    <div ref={box} className="hb" data-phase={phase} data-still={still ? "1" : undefined} aria-hidden="true">
      <div className="hb-halo" />

      {/* Ce que le commerçant écrit */}
      <div className="hb-prompt">
        <p className="hb-prompt-label">
          <span className="hb-live-dot" /> Vous écrivez
        </p>
        <div className="hb-prompt-row">
          <p className="hb-prompt-text">
            {s.prompt.slice(0, typed)}
            <span className="hb-caret" />
          </p>
          <span className="hb-go">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 10h11M11 5l5 5-5 5" />
            </svg>
            <span className="hb-go-ring" />
          </span>
        </div>
      </div>

      {/* Le téléphone où le site se construit */}
      <div className="hb-phone">
        <div className="hb-screen" style={vars} key={i}>
          <div className="hb-url">
            <svg viewBox="0 0 12 12" width="9" height="9" fill="currentColor"><path d="M3 5V4a3 3 0 0 1 6 0v1h.5A1.5 1.5 0 0 1 11 6.5v4A1.5 1.5 0 0 1 9.5 12h-7A1.5 1.5 0 0 1 1 10.5v-4A1.5 1.5 0 0 1 2.5 5zm1.5 0h3V4a1.5 1.5 0 0 0-3 0z" /></svg>
            <span className="hb-url-text">siteclic.vercel.app/s/{s.url}</span>
          </div>

          <div className="hb-grid">
            <span style={{ left: "8%" }} /><span style={{ left: "50%" }} /><span style={{ left: "92%" }} />
            <i style={{ top: "13%" }} /><i style={{ top: "52%" }} /><i style={{ top: "75%" }} />
          </div>

          <div className="hb-b hb-nav" style={{ ["--d" as string]: 0 }}>
            <div className="hb-c">
              <span className="hb-name">{s.name}</span>
              <span className="hb-burger"><i /><i /></span>
            </div>
          </div>

          <div className="hb-b hb-hero" style={{ ["--d" as string]: 1 }}>
            <div className="hb-c" style={{ background: s.photo }}>
              <span className="hb-grain" />
              <span className="hb-shade" />
              <p className="hb-kicker">{s.kicker}</p>
              <p className="hb-title">{s.title}</p>
            </div>
          </div>

          <div className="hb-row">
            {s.items.map(([n, p], k) => (
              <div key={n} className="hb-b hb-card" style={{ ["--d" as string]: 2 + k }}>
                <div className="hb-c">
                  <span className="hb-thumb" style={{ background: s.thumbs[k] }} />
                  <span className="hb-item">{n}</span>
                  <span className="hb-price">{p}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="hb-b hb-info" style={{ ["--d" as string]: 4 }}>
            <div className="hb-c">
              <span className="hb-open" /> {s.info}
            </div>
          </div>

          <div className="hb-b hb-cta" style={{ ["--d" as string]: 5 }}>
            <div className="hb-c">{s.cta}</div>
          </div>
        </div>

        <div className="hb-badge">
          <span className="hb-check">
            <svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 10.5l3.2 3L15 7" /></svg>
          </span>
          <span>
            <b>En ligne</b>
            <small>siteclic.vercel.app/s/{s.url}</small>
          </span>
        </div>
      </div>

      <p className="hb-caption" key={phase === "out" ? "live" : phase}>{CAPTION[phase]}</p>

      {/* Les 3 étapes, pour que ce soit clair */}
      <ol className="hb-steps">
        {STEPS.map((st) => {
          const idx = STEPS.findIndex((x) => x.key.includes(phase));
          const me = STEPS.indexOf(st);
          return (
            <li key={st.n} className={me === idx ? "is-now" : me < idx ? "is-done" : ""}>
              <span className="hb-step-n">{me < idx ? "✓" : st.n}</span>
              {st.t}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
