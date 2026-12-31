"use client";

import { useEffect, useRef } from "react";
import { Cursor } from "./Cursor";
import { calm, ease, easeOut, tween } from "./motion";

/* Le clic d'ouverture. Le curseur du logo clique sur « clic. », une onde orange part du mot,
   et le site de la boulangerie apparaît là où elle passe. Puis le curseur fait une vraie modification.
   Le texte et les boutons sont lisibles et utilisables dès le début. Un geste de la personne arrête tout. */
export function HeroStage({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const wave = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current, cur = cursor.current, ring = wave.current;
    const site = el?.querySelector<HTMLElement>("[data-site]");
    const word = el?.querySelector<HTMLElement>("[data-clic]");
    const ask = el?.querySelector<HTMLButtonElement>("[data-ask]");
    if (!el || !cur || !ring || !site || !word || !ask) return;

    let over = false;
    let x = 0, y = 0;
    const halt = () => over;
    const show = () => { site.style.clipPath = "none"; site.style.animation = "none"; };
    const end = () => { over = true; show(); ring.style.opacity = "0"; cur.style.opacity = "0"; };
    if (calm()) { show(); return; }

    const spot = (t: HTMLElement, fx = 0.5, fy = 0.6) => {
      const a = el.getBoundingClientRect(), b = t.getBoundingClientRect();
      return [b.left - a.left + b.width * fx, b.top - a.top + b.height * fy] as const;
    };
    const place = () => { cur.style.transform = `translate(${x}px, ${y}px)`; };
    /** Trajet courbe : la hauteur part après la largeur, comme une vraie main. */
    const go = async (tx: number, ty: number, ms: number) => {
      const x0 = x, y0 = y;
      await tween(ms, (t) => { x = x0 + (tx - x0) * ease(Math.min(1, t * 1.12)); y = y0 + (ty - y0) * ease(Math.max(0, (t - 0.1) / 0.9)); place(); }, halt);
    };
    const press = async (t: HTMLElement) => {
      cur.firstElementChild!.animate([{ transform: "scale(1)" }, { transform: "scale(.74)" }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
      t.animate([{ transform: "none" }, { transform: "translateY(.05em) scale(.95)" }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.3,1.6,.5,1)" });
      await tween(110, () => {}, halt);
    };
    /** L'onde : un cercle qui grandit depuis (cx, cy). `reveal` découvre le site au même rythme. */
    const ripple = (cx: number, cy: number, max: number, ms: number, reveal: boolean) => {
      const [sx, sy] = spot(site, 0, 0);
      ring.style.setProperty("--x", `${cx}px`);
      ring.style.setProperty("--y", `${cy}px`);
      return tween(ms, (t) => {
        const r = max * easeOut(t);
        ring.style.setProperty("--r", `${r}px`);
        ring.style.opacity = String(Math.min(1, (1 - t) * 2.4));
        if (reveal) site.style.clipPath = `circle(${r}px at ${cx - sx}px ${cy - sy}px)`;
      }, halt).then(() => { if (reveal) show(); });
    };
    const seen = (t: Element, part: number) => new Promise<void>((ok) => {
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting || over) { io.disconnect(); ok(); } }, { threshold: part });
      io.observe(t);
      stops.push(() => { io.disconnect(); ok(); });
    });
    const stops: (() => void)[] = [];

    (async () => {
      site.style.animation = "none";
      site.style.clipPath = "circle(0px at 0 0)";
      const box = el.getBoundingClientRect();
      const wide = box.width >= 768;
      [x, y] = [box.width * 0.78, Math.min(box.height, window.innerHeight) * 0.92];
      place();
      await tween(260, () => {}, halt);
      if (over) return;
      cur.style.opacity = "1";
      const target = spot(word, 0.62, 0.72);
      await go(target[0], target[1], wide ? 1000 : 850);
      if (over) return;
      await press(word);
      const far = Math.hypot(Math.max(target[0], box.width - target[0]), Math.max(target[1], box.height - target[1])) + 160;
      await ripple(target[0], target[1], far, wide ? 1500 : 1900, true);
      if (over) return;

      // Deuxième geste : une vraie modification, sur le vrai bouton de la démonstration (sur téléphone, il est plus bas dans la page).
      const near = ask.getBoundingClientRect().bottom < window.innerHeight;
      if (!near) cur.style.opacity = "0";
      await seen(ask, 1);
      if (over) return;
      if (!near) { [x, y] = spot(ask, 1.3, 2.6); place(); cur.style.opacity = "1"; }
      const b = spot(ask, 0.86, 0.62);
      await go(b[0], b[1], wide ? 950 : 700);
      if (over) return;
      await press(ask);
      if (ask.getAttribute("aria-pressed") === "false") ask.click();
      await ripple(b[0], b[1], 420, 900, false);
      await tween(500, () => {}, halt);
      await tween(450, (t) => { cur.style.opacity = String(1 - t); }, halt);
      over = true;
    })();

    const stop = (e: Event) => { if (e.isTrusted) end(); };
    el.addEventListener("pointerdown", stop);
    window.addEventListener("keydown", stop);
    return () => { end(); stops.forEach((f) => f()); el.removeEventListener("pointerdown", stop); window.removeEventListener("keydown", stop); };
  }, []);

  return (
    <section ref={root} id="contenu" className="relative overflow-clip">
      <div className={className}>{children}</div>
      <div ref={wave} className="clic-wave" aria-hidden="true" />
      <div ref={cursor} className="clic-cursor" aria-hidden="true"><Cursor className="block h-14 w-14 md:h-[4.5rem] md:w-[4.5rem]" /></div>
    </section>
  );
}
