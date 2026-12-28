"use client";

import Link from "next/link";
import { useState } from "react";

/* Démonstration de l'accueil : le visiteur appuie sur une phrase et voit la page d'une boulangerie fictive changer.
   Tout est écrit ici (aucun appel à l'IA) : c'est un exemple de ce que fait l'éditeur, pas l'éditeur lui-même. */

const ASKS = [
  { id: "prix", ask: "La baguette passe à 1,30 €", done: "C'est fait, le nouveau prix est dans votre carte." },
  { id: "samedi", ask: "Le samedi, on ferme à 19h", done: "C'est fait, l'horaire du samedi est à jour." },
  { id: "tarte", ask: "Ajoute la tarte aux figues à 4,50 €", done: "C'est fait, la tarte est dans votre carte." },
  { id: "conges", ask: "On est fermés mardi 5", done: "C'est fait, vos clients le voient en haut de la page." },
] as const;
type AskId = (typeof ASKS)[number]["id"];

export function EditDemo() {
  const [on, setOn] = useState<AskId[]>([]);
  const [said, setSaid] = useState("");
  const has = (id: AskId) => on.includes(id);

  const toggle = (id: AskId) => {
    const undo = has(id);
    setOn(undo ? on.filter((x) => x !== id) : [...on, id]);
    setSaid(undo ? "C'est annulé, la page est comme avant." : ASKS.find((a) => a.id === id)!.done);
  };

  return (
    <div className="grid gap-x-16 gap-y-8 md:grid-cols-2 md:grid-rows-[auto_1fr]">
      <div>
        <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Écrivez-le, votre site change.</h2>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
          Un prix, un horaire, un jour de congé : vous l&apos;écrivez comme un message. Essayez avec cette boulangerie, appuyez sur une phrase.
        </p>
      </div>
      {/* Sur téléphone, la page de la boulangerie passe avant les phrases : on la voit changer sous le doigt. */}
      <div className="order-3 md:order-none md:col-start-1">
        <ul className="grid gap-3">
          {ASKS.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                aria-pressed={has(a.id)}
                onClick={() => toggle(a.id)}
                className={`press flex min-h-14 w-full items-center justify-between gap-4 rounded-2xl rounded-bl-sm border px-5 py-3 text-left text-[17px] font-medium sm:w-fit ${
                  has(a.id) ? "border-clic bg-clic text-onclic" : "border-line bg-card hover:border-ink/50"
                }`}
              >
                {a.ask}
                {has(a.id) && <span className="shrink-0 text-sm font-normal underline underline-offset-2">Annuler</span>}
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="mt-5 min-h-12 text-muted sm:min-h-6">{said}</p>
      </div>

      {/* La page de la boulangerie */}
      <div className="order-2 mx-auto w-full max-w-md self-center overflow-hidden md:order-none md:col-start-2 md:row-span-2 md:row-start-1 rounded-[1.75rem] bg-[#f3efe4] text-[#23180f]">
        <div className={`demo-fold ${has("conges") ? "is-open" : ""}`} aria-hidden={!has("conges")}>
          <p className="overflow-hidden bg-[#7a2e14] text-center font-medium text-white"><span className="block px-5 py-3">Fermé exceptionnellement mardi 5</span></p>
        </div>
        <div className="px-6 pb-7 pt-6 sm:px-8">
          <p className="font-display text-3xl font-bold tracking-tight">Maison Avelline</p>
          <p className="mt-1 text-[#6a5844]">Boulangerie au levain, à Bandol</p>

          <dl className="mt-6 border-t-2 border-[#23180f] text-[17px]">
            <Row label="Baguette de tradition"><Swap on={has("prix")} from="1,20 €" to="1,30 €" /></Row>
            <Row label="Pain au levain">3,20 €</Row>
            <Row label="Croissant">1,30 €</Row>
            <div className={`demo-fold ${has("tarte") ? "is-open" : ""}`} aria-hidden={!has("tarte")}>
              <div className="overflow-hidden"><Row label="Tarte aux figues"><span className={has("tarte") ? "demo-mark" : ""}>4,50 €</span></Row></div>
            </div>
          </dl>

          <dl className="mt-6 text-[#6a5844]">
            <div className="flex justify-between py-1"><dt>Mardi au vendredi</dt><dd className="tabular-nums">6h à 19h30</dd></div>
            <div className="flex justify-between py-1"><dt>Samedi</dt><dd className="tabular-nums"><Swap on={has("samedi")} from="6h à 19h30" to="6h à 19h" /></dd></div>
          </dl>
        </div>
        <p className="border-t border-[#23180f]/15 px-6 py-3 text-sm text-[#6a5844] sm:px-8">
          Commerce fictif. <Link href="/exemples/maison-avelline" className="font-medium text-[#23180f] underline underline-offset-2">Voir son site d&apos;exemple</Link>
        </p>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#23180f]/15 py-3">
      <dt>{label}</dt>
      <dd className="font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

/** Valeur qui change : la clé relance l'animation, la nouvelle valeur est surlignée. */
function Swap({ on, from, to }: { on: boolean; from: string; to: string }) {
  return <span key={String(on)} className={on ? "demo-mark" : ""}>{on ? to : from}</span>;
}
