"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Cursor } from "./Cursor";
import { calm, ease, easeOut, tween } from "./motion";

type Site = { slug: string; name: string };

/* L'ouverture. Un site d'exemple est affiché dès le départ, sans attendre le script.
   Puis, une seule fois, le curseur du logo clique sur « clic. » : l'onde orange part du mot et un autre site apparaît derrière elle.
   Si la personne touche, défile ou a demandé moins d'animations, rien ne se joue. */
export function HeroStage({ children, sites }: { children: React.ReactNode; sites: readonly Site[] }) {
  const root = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false); // le deuxième site ne se télécharge que si l'effet va se jouer
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (calm() || window.scrollY > 40) return;
    const start = () => setPlay(true);
    if (document.readyState === "complete") { start(); return; }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  useEffect(() => {
    const el = root.current, cur = cursor.current, ring = wave.current, next = second.current;
    const word = el?.querySelector<HTMLElement>("[data-clic]");
    const img = next?.querySelector("img");
    if (!play || !el || !cur || !ring || !next || !word || !img) return;

    let over = false;
    let revealing = false;
    const halt = () => over;
    const end = () => {
      if (over) return;
      over = true;
      ring.style.opacity = "0";
      cur.style.opacity = "0";
      if (revealing) { next.style.clipPath = "none"; setShown(1); }
    };

    (async () => {
      await img.decode().catch(end);
      await tween(700, () => {}, halt);
      if (over || window.scrollY > 40) return end();

      const a = el.getBoundingClientRect(), b = word.getBoundingClientRect(), c = next.getBoundingClientRect();
      const x1 = b.left - a.left + b.width * 0.62, y1 = b.top - a.top + b.height * 0.72;
      const x0 = Math.min(a.width - 70, x1 + 260), y0 = y1 + 220;
      cur.style.opacity = "1";
      // Trajet courbe : la hauteur part après la largeur, comme une vraie main.
      await tween(650, (t) => {
        cur.style.transform = `translate(${x0 + (x1 - x0) * ease(Math.min(1, t * 1.12))}px, ${y0 + (y1 - y0) * ease(Math.max(0, (t - 0.1) / 0.9))}px)`;
      }, halt);
      if (over) return;
      cur.firstElementChild!.animate([{ transform: "scale(1)" }, { transform: "scale(.74)" }, { transform: "scale(1)" }], { duration: 300, easing: "ease-out" });
      await tween(110, () => {}, halt);
      if (over) return;

      revealing = true;
      const cx = x1 - (c.left - a.left), cy = y1 - (c.top - a.top);
      const far = Math.hypot(Math.max(x1, a.width - x1), Math.max(y1, a.height - y1)) + 160;
      ring.style.setProperty("--x", `${x1}px`);
      ring.style.setProperty("--y", `${y1}px`);
      await tween(1300, (t) => {
        const r = far * easeOut(t);
        ring.style.setProperty("--r", `${r}px`);
        ring.style.opacity = String(Math.min(1, (1 - t) * 2.4));
        next.style.clipPath = `circle(${r}px at ${cx}px ${cy}px)`;
        if (t > 0.5) cur.style.opacity = "0";
      }, halt);
      end();
    })();

    const stop = () => end();
    window.addEventListener("pointerdown", stop);
    window.addEventListener("scroll", stop, { passive: true });
    return () => { over = true; window.removeEventListener("pointerdown", stop); window.removeEventListener("scroll", stop); };
  }, [play]);

  const now = sites[shown];
  return (
    <section ref={root} id="contenu" className="relative overflow-clip">
      <div className="mx-auto max-w-6xl px-5 pt-8 md:flex md:min-h-[min(50rem,calc(100svh-4rem))] md:items-center md:py-14">
        <div className="md:w-[46%] md:pr-6">{children}</div>
      </div>
      <Link href={`/exemples/${now.slug}`} className="hero-site block">
        <span className="hero-shot">
          <Shot slug={sites[0].slug} first />
          <span ref={second} className="hero-next">{play && <Shot slug={sites[1].slug} />}</span>
        </span>
        <span className="hero-note">{now.name}, commerce fictif. <u>Ouvrir ce site</u></span>
      </Link>
      <div ref={wave} className="clic-wave" aria-hidden="true" />
      <div ref={cursor} className="clic-cursor" aria-hidden="true"><Cursor className="block h-14 w-14 md:h-[4.5rem] md:w-[4.5rem]" /></div>
    </section>
  );
}

/** La capture du site : version téléphone sur téléphone, version ordinateur sur grand écran. */
function Shot({ slug, first = false }: { slug: string; first?: boolean }) {
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={`/captures/${slug}-ordi.webp`} width={1440} height={1000} />
      <img src={`/captures/${slug}-haut.webp`} alt="" width={702} height={1300} fetchPriority={first ? "high" : "low"} />
    </picture>
  );
}
