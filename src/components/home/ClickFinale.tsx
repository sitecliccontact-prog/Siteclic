"use client";

import { useRef } from "react";
import { calm, clamp, useOnScroll } from "./motion";

/** Fin de page : le même clic qu'en haut, et l'orange remplit l'écran au défilement. */
export function ClickFinale({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLElement>(null);
  useOnScroll(box, (r, h) => {
    if (calm()) return;
    box.current?.style.setProperty("--p", clamp((h * 0.72 - r.top) / Math.min(r.height * 0.8, h * 0.55)).toFixed(4));
  });
  return (
    <section ref={box} className="finale">
      <div className="finale-dark" aria-hidden="true" inert>{children}</div>
      <div className="finale-clic">{children}</div>
    </section>
  );
}
