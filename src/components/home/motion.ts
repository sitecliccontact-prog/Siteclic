import { useEffect, type RefObject } from "react";

/* Outils communs aux effets de l'accueil. Tout s'arrête si la personne a demandé moins d'animations. */

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
/** Départ et arrivée en douceur. */
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Joue `draw(0 → 1)` pendant `ms`. S'arrête net si `stop()` devient vrai. */
export function tween(ms: number, draw: (t: number) => void, stop: () => boolean = () => false) {
  return new Promise<void>((done) => {
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = clamp((now - start) / ms);
      if (stop()) return done();
      draw(t);
      if (t < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

/** Appelle `draw` pendant le défilement, une fois par image, et seulement quand l'élément est à l'écran. */
export function useOnScroll(ref: RefObject<HTMLElement | null>, draw: (rect: DOMRect, screen: number) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const run = () => { frame = 0; draw(el.getBoundingClientRect(), window.innerHeight); };
    const ask = () => { frame ||= requestAnimationFrame(run); };
    const near = new IntersectionObserver(([e]) => {
      window[e.isIntersecting ? "addEventListener" : "removeEventListener"]("scroll", ask, { passive: true } as AddEventListenerOptions);
      ask();
    }, { rootMargin: "20% 0px" });
    near.observe(el);
    window.addEventListener("resize", ask);
    return () => { near.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
