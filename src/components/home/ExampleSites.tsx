"use client";

import Link from "next/link";
import { useRef } from "react";
import { calm, clamp, useOnScroll } from "./motion";

type Item = { slug: string; name: string; place: string; long: string };

/** Les trois sites d'exemple : ils défilent dans leur cadre avec la page, et jusqu'en bas quand on les survole. */
export function ExampleSites({ items }: { items: Item[] }) {
  const list = useRef<HTMLUListElement>(null);
  useOnScroll(list, (r, h) => {
    if (calm()) return;
    list.current?.style.setProperty("--p", clamp((h * 0.42 - r.top) / (h * 0.25 + r.height * 0.8)).toFixed(4));
  });
  return (
    <ul ref={list} className="mx-auto mt-12 flex max-w-6xl snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-8 md:overflow-visible">
      {items.map((s, i) => (
        <li key={s.slug} className="w-[74vw] max-w-[20rem] shrink-0 snap-start md:w-auto md:max-w-none">
          <Link href={`/exemples/${s.slug}`} className="ex-card group block">
            <span className="relative block aspect-[780/1440] overflow-hidden rounded-[1.75rem] ring-1 ring-white/15 transition-shadow duration-300 group-hover:ring-2 group-hover:ring-clic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.long} alt={`Le site de ${s.name} sur un téléphone`} width={702} height={5220} loading="lazy" className="ex-site block h-auto w-full" style={{ "--k": [0.5, 0.72, 0.42][i % 3] } as React.CSSProperties} />
            </span>
            <span className="mt-5 block font-display text-2xl font-semibold">{s.name}</span>
            <span className="mt-1 block text-muted">{s.place}</span>
            <span className="mt-3 inline-block py-1 font-medium underline decoration-clic decoration-2 underline-offset-4">Ouvrir ce site</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
