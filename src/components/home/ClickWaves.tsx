"use client";

import { useEffect } from "react";
import { calm } from "./motion";

/** Chaque clic sur l'accueil fait une petite onde, comme le point orange du logo. */
export function ClickWaves() {
  useEffect(() => {
    if (calm()) return;
    const make = (e: PointerEvent) => {
      if (e.button) return;
      const s = document.createElement("span");
      s.className = "clic-tap";
      s.style.left = `${e.clientX}px`;
      s.style.top = `${e.clientY}px`;
      s.addEventListener("animationend", () => s.remove());
      document.body.append(s);
    };
    window.addEventListener("pointerdown", make, { passive: true });
    return () => window.removeEventListener("pointerdown", make);
  }, []);
  return null;
}
