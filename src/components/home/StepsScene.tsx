"use client";

import { useEffect, useRef, useState } from "react";
import { MiniSite } from "./MiniSite";
import { calm, clamp, useOnScroll } from "./motion";

const ANSWERS = [["Votre métier ?", "Boulangerie"], ["Votre ville ?", "Bandol"], ["Que proposez-vous ?", "Pain au levain, croissants"]];
const LETTERS = ANSWERS.reduce((n, [, a]) => n + a.length, 0);

type Step = { t: string; d: string };

/** Trois étapes : le téléphone reste à l'écran, et le site s'y construit au rythme du défilement. */
export function StepsScene({ steps, children }: { steps: Step[]; children?: React.ReactNode }) {
  const list = useRef<HTMLOListElement>(null);
  const [[a, b, c], set] = useState([0, 0, 0]);
  useEffect(() => { if (calm()) set([1, 1, 1]); }, []);
  useOnScroll(list, (_, h) => {
    if (calm() || !list.current) return;
    const wide = window.innerWidth >= 768;
    const line = h * (wide ? 0.62 : 0.9);
    const p = [...list.current.children].map((li) => {
      const r = li.getBoundingClientRect();
      return Math.round(clamp((line - r.top) / (r.height * 0.72)) * 200) / 200;
    });
    set((old) => (p.every((v, i) => v === old[i]) ? old : [p[0], p[1], p[2]]));
  });
  const now = c > 0.05 ? 2 : b > 0.05 ? 1 : 0;

  let left = Math.round(a * 1.15 * LETTERS);
  return (
    <div className="mt-8 md:mt-4 md:grid md:grid-cols-[1.15fr_1fr] md:gap-14">
      <div className="steps-stage md:order-2">
        <div className="steps-phone" style={{ "--b": b, "--c": c } as React.CSSProperties} aria-hidden="true">
          <div className="steps-bar"><i />maison-avelline <span>en ligne</span></div>
          <div className="steps-screen">
            <div className="steps-chat" style={{ opacity: clamp(1 - b * 5) }}>
              {ANSWERS.map(([q, r]) => {
                const shown = r.slice(0, clamp(left, 0, r.length));
                const active = left >= 0 && left < r.length;
                left -= r.length;
                return <div key={q}><p>{q}</p>{(shown || active) && <b>{shown}<u className={active ? "is-on" : ""} /></b>}</div>;
              })}
            </div>
            <div className="steps-plan" style={{ opacity: clamp(b * 6) }}><MiniSite plan /></div>
            <div className="steps-site"><MiniSite /></div>
            <div className="steps-scan" style={{ opacity: b > 0.12 && b < 0.99 ? 1 : 0 }} />
          </div>
          <div className={`steps-note ${c > 0.55 ? "is-in" : ""}`}><i />Commande : 2 baguettes, 8 h</div>
          {c > 0.3 && <div className="steps-ring" />}
        </div>
      </div>
      <div className="md:order-1">
        <ol ref={list}>
          {steps.map((s, i) => (
            <li key={s.t} className={`steps-step ${now === i ? "is-now" : ""}`}>
              <span aria-hidden="true" className="font-display text-6xl font-bold leading-none text-clic md:text-8xl">{i + 1}</span>
              <h3 className="mt-3 font-display text-3xl font-semibold md:mt-5 md:text-4xl">{s.t}</h3>
              <p className="mt-3 max-w-md text-lg leading-relaxed text-muted">{s.d}</p>
              {i === steps.length - 1 && children}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
