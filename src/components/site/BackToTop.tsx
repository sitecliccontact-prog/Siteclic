"use client";

import { useEffect, useState } from "react";

/* Jury-500 n°145 : petite flèche discrète « Retour en haut », qui apparaît après 3 écrans. */
export function BackToTop({ label }: { label: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setShow(window.scrollY > window.innerHeight * 3));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, []);
  if (!show) return null;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <button type="button" className="s-totop" aria-label={label} onClick={() => window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" })}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5 12l7-7 7 7" /></svg>
    </button>
  );
}
