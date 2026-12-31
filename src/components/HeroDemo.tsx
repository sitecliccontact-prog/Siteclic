"use client";

import { useState } from "react";

/* Accueil : le site d'une boulangerie fictive, à modifier en touchant une phrase.
   Tout est écrit ici (aucun appel à l'IA, donc aucun coût) : c'est un exemple de ce que fait l'éditeur, pas l'éditeur lui-même.
   Le cadre garde la même hauteur : quand une ligne s'ajoute, c'est la photo qui laisse la place. */

const ASKS = [
  { id: "prix", ask: "La baguette passe à 1,40 €", done: "Le nouveau prix est dans votre carte." },
  { id: "titre", ask: "En grand, mets « Chaud dès 6 h »", done: "Votre titre est changé." },
  { id: "conges", ask: "On est fermés ce jeudi", done: "Vos clients le voient en haut de la page." },
] as const;
type AskId = (typeof ASKS)[number]["id"];

export function HeroDemo({ title }: { title: React.ReactNode }) {
  const [on, setOn] = useState<AskId[]>([]);
  const [said, setSaid] = useState("");
  const has = (id: AskId) => on.includes(id);

  const toggle = (id: AskId) => {
    const undo = has(id);
    setOn(undo ? on.filter((x) => x !== id) : [...on, id]);
    setSaid(undo ? "C'est annulé, la page est comme avant." : ASKS.find((a) => a.id === id)!.done);
  };

  return (
    <div className="grid gap-x-16 md:grid-cols-[1fr_1fr] md:grid-rows-[1fr_auto_1fr]">
      <div className="md:col-start-1 md:row-start-1 md:self-end">
        {title}
        <p className="mt-4 max-w-md text-lg leading-relaxed text-soft">Vous écrivez ou vous parlez, l&apos;IA fait la modification. Touchez une phrase pour essayer.</p>
      </div>
      <div className="demo-site relative mt-7 flex h-[21rem] w-full max-w-[27rem] flex-col overflow-hidden rounded-[1.75rem] bg-[#17110c] text-[#f4e9da] md:col-start-2 md:row-span-3 md:row-start-1 md:mt-0 md:h-[34rem] md:justify-self-end">
        <Fold open={has("conges")}>
          <p className="bg-[#d9893b] px-5 py-2.5 text-center text-[15px] font-semibold text-[#17110c]">Fermé exceptionnellement ce jeudi</p>
        </Fold>
        <div className="relative min-h-0 flex-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/captures/pains.webp" alt="" width={900} height={783} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_60%]" />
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
        </dl>
      </div>

      {/* Ce que le commerçant écrit */}
      <div className="mt-5 md:col-start-1 md:row-start-2 md:mt-8">
      <ul className="flex flex-wrap gap-2 md:flex-col md:items-start md:gap-3">
        {ASKS.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              aria-pressed={has(a.id)}
              onClick={() => toggle(a.id)}
              className={`press min-h-11 rounded-2xl rounded-br-sm px-4 py-2.5 text-left font-medium ${
                has(a.id) ? "bg-clic text-onclic" : "bg-ink text-cream hover:bg-white"
              }`}
            >
              {a.ask}
            </button>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-4 min-h-6 text-soft">{said}</p>
      </div>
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
