import Link from "next/link";

type Item = { slug: string; name: string; place: string; long: string };

/** Les trois sites d'exemple. Ils défilent dans leur cadre avec la page : c'est du CSS (view-timeline), sans script.
    Là où le navigateur ne le connaît pas, on voit simplement le haut du site. */
export function ExampleSites({ items }: { items: Item[] }) {
  return (
    <ul className="mx-auto mt-9 flex max-w-6xl snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 [scrollbar-width:none] md:mt-14 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible">
      {items.map((s) => (
        <li key={s.slug} className="w-[76vw] max-w-[20rem] shrink-0 snap-start md:w-auto md:max-w-none">
          <Link href={`/exemples/${s.slug}`} className="block">
            <span className="ex-frame relative block aspect-[10/17] overflow-hidden rounded-[1.75rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.long} alt={`Le site de ${s.name} sur un téléphone`} width={620} height={2650} loading="lazy" className="ex-site block h-auto w-full" />
            </span>
            <span className="mt-5 block font-display text-2xl font-semibold">{s.name}</span>
            <span className="mt-1 block text-soft">{s.place}</span>
            <span className="mt-2 inline-block py-1 font-medium underline decoration-clic decoration-2 underline-offset-4">Ouvrir ce site</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
