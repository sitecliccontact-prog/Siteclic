"use client";

import { useEffect, useRef, useState } from "react";

/* Accueil : le site d'une boulangerie fictive, à modifier en touchant une phrase.
   Tout est écrit ici (aucun appel à l'IA, donc aucun coût) : c'est un exemple de ce que fait l'éditeur, pas l'éditeur lui-même.
   Le cadre garde la même hauteur : quand une ligne s'ajoute, c'est la photo qui laisse la place. */

const ASKS = [
  { id: "prix", ask: "La baguette passe à 1,40 €", done: "Le nouveau prix est dans votre carte." },
  { id: "tarte", ask: "Ajoute la tarte aux figues à 4,80 €", done: "La tarte aux figues est dans votre carte." },
  { id: "titre", ask: "En grand, mets « Chaud dès 6 h »", done: "Votre titre est changé." },
  { id: "conges", ask: "On est fermés ce jeudi", done: "Vos clients le voient en haut de la page." },
] as const;
type AskId = (typeof ASKS)[number]["id"];

export function HeroDemo() {
  const [on, setOn] = useState<AskId[]>([]);
  const [said, setSaid] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const has = (id: AskId) => on.includes(id);

  /* Une seule fois, quand le site est bien visible : la première phrase s'applique toute seule, pour montrer le principe. */
  useEffect(() => {
    if (!box.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const seen = new IntersectionObserver(([e]) => {
      clearTimeout(timer);
      if (!e.isIntersecting || touched.current) return;
      timer = setTimeout(() => {
        if (touched.current) return;
        touched.current = true;
        setOn(["prix"]);
        setSaid(ASKS[0].done);
      }, 1400);
    }, { threshold: 0.6 });
    seen.observe(box.current);
    return () => { seen.disconnect(); clearTimeout(timer); };
  }, []);

  const toggle = (id: AskId) => {
    touched.current = true;
    const undo = has(id);
    setOn(undo ? on.filter((x) => x !== id) : [...on, id]);
    setSaid(undo ? "C'est annulé, la page est comme avant." : ASKS.find((a) => a.id === id)!.done);
  };

  return (
    <div ref={box} className="mx-auto w-full max-w-[27rem]">
      {/* Le site */}
      <div className="flex h-[27.5rem] flex-col overflow-hidden rounded-[1.75rem] bg-[#17110c] text-[#f4e9da] ring-1 ring-white/15 sm:h-[30rem]">
        <Fold open={has("conges")}>
          <p className="bg-[#d9893b] px-5 py-2.5 text-center text-[15px] font-semibold text-[#17110c]">Fermé exceptionnellement ce jeudi</p>
        </Fold>
        <div className="relative min-h-0 flex-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/captures/pains.webp" alt="" width={900} height={783} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[50%_60%]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,#17110c,rgba(23,17,12,.5)_55%,rgba(23,17,12,.55))]" />
          <div className="absolute inset-0 flex flex-col justify-between px-6 pb-3 pt-5 font-(family-name:--font-demo)">
            <p className="text-xl">Maison Avelline</p>
            <p key={String(has("titre"))} className={`text-[2.1rem] leading-[1.04] sm:text-[2.4rem] ${has("titre") ? "demo-mark-title" : ""}`}>
              {has("titre") ? "Chaud dès 6 h" : "Le four s’allume à 4 heures"}
            </p>
          </div>
        </div>
        <dl className="px-6 pb-5 pt-2 text-[17px]">
          <Row label="Baguette tradition"><Swap on={has("prix")} from="1,30 €" to="1,40 €" /></Row>
          <Row label="Croissant pur beurre">1,40 €</Row>
          <Row label="Fougasse aux olives">4,50 €</Row>
          <Fold open={has("tarte")}><Row label="Tarte aux figues"><span className={has("tarte") ? "demo-mark !mr-0" : ""}>4,80 €</span></Row></Fold>
        </dl>
      </div>

      {/* Ce que le commerçant écrit */}
      <p role="status" className="mt-5 min-h-6 font-medium">{said || "Touchez une phrase, le site change."}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {ASKS.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              aria-pressed={has(a.id)}
              onClick={() => toggle(a.id)}
              className={`press min-h-11 rounded-2xl rounded-br-sm px-4 py-2.5 text-left text-[15px] font-medium ${
                has(a.id) ? "bg-clic text-onclic" : "bg-ink text-cream hover:bg-white"
              }`}
            >
              {a.ask}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
  return <div className={`demo-fold ${open ? "is-open" : ""}`} aria-hidden={!open}><div className="overflow-hidden">{children}</div></div>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#f4e9da]/15 py-2.5">
      <dt>{label}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/** Valeur qui change : la clé relance l'animation, la nouvelle valeur est surlignée. */
function Swap({ on, from, to }: { on: boolean; from: string; to: string }) {
  return <span key={String(on)} className={on ? "demo-mark" : ""}>{on ? to : from}</span>;
}
