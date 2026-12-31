"use client";

import { useEffect, useRef, useState } from "react";
import { MiniSite } from "./MiniSite";
import { calm, ease, tween } from "./motion";

/** Avant / après à faire glisser. La ligne bouge une fois toute seule pour montrer le geste. */
export function OldNew() {
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [x, setX] = useState(50);
  useEffect(() => {
    if (!box.current || calm()) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const stop = () => touched.current;
      (async () => {
        await tween(700, (t) => setX(50 + 42 * ease(t)), stop);
        await tween(350, () => {}, stop);
        await tween(1500, (t) => setX(92 - 78 * ease(t)), stop);
        await tween(250, () => {}, stop);
        await tween(800, (t) => setX(14 + 36 * ease(t)), stop);
      })();
    }, { threshold: 0.7 });
    io.observe(box.current);
    return () => { touched.current = true; io.disconnect(); };
  }, []);
  return (
    <div ref={box} className="oldnew" style={{ "--x": `${x}%` } as React.CSSProperties}>
      <div className="oldnew-new" aria-hidden="true"><MiniSite /></div>
      <div className="oldnew-old" aria-hidden="true">
        <div className="old">
          <h4>~ MAISON AVELLINE ~</h4>
          <nav><u>Accueil</u> | <u>Produits</u> | <u>Livre d&apos;or</u></nav>
          <p><b>Bienvenue sur notre site !!!</b></p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/captures/pains.webp" alt="" loading="lazy" width={900} height={783} />
          <table><tbody><tr><td>Baguette</td><td>1,30 €</td></tr><tr><td>Croissant</td><td>1,40 €</td></tr></tbody></table>
          <p className="old-new">NOUVEAU : la fougasse aux olives</p>
          <p>Vous êtes le visiteur n° 004 812</p>
        </div>
      </div>
      <div className="oldnew-line" aria-hidden="true"><span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m8 7-5 5 5 5M16 7l5 5-5 5" /></svg></span></div>
      <input type="range" min={0} max={100} value={x} aria-label="Comparer l'ancien site et le nouveau" onPointerDown={() => { touched.current = true; }} onChange={(e) => { touched.current = true; setX(Number(e.target.value)); }} />
    </div>
  );
}
