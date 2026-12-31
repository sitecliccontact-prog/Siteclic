import Link from "next/link";
import { Logo } from "@/components/Logo";

/* Morceaux partagés par l'accueil et la page /tarifs. */

/** Le même bouton partout : même nom, même couleur. */
export function CreateLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/inscription" className={`press block rounded-full bg-clic px-7 text-center text-lg font-semibold text-onclic hover:bg-clic-dark ${className}`}>
      Créer mon site
    </Link>
  );
}

export function Questions({ items }: { items: [string, string][] }) {
  return (
    <div className="divide-y divide-line border-b border-line">
      {items.map(([q, a]) => (
        <details key={q} className="group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-5 font-display text-xl font-medium leading-snug [&::-webkit-details-marker]:hidden">
            {q.replace(/ \?$/, "\u00a0?")}
            <span aria-hidden="true" className="text-2xl leading-none text-clic group-open:rotate-45">+</span>
          </summary>
          <p className="pb-5 text-[1.0625rem] leading-relaxed text-ink/80">{a}</p>
        </details>
      ))}
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center">
        <Logo />
        <nav aria-label="Informations" className="flex flex-wrap gap-x-5 [&_a]:py-2">
          <a href="mailto:siteclic.contact@gmail.com" className="hover:text-ink">siteclic.contact@gmail.com</a>
          <Link href="/tarifs" className="hover:text-ink">Tarifs et questions</Link>
          <Link href="/mentions-legales" className="hover:text-ink">Mentions légales</Link>
          <Link href="/confidentialite" className="hover:text-ink">Confidentialité</Link>
          <Link href="/cgv" className="hover:text-ink">Conditions de vente</Link>
        </nav>
        <p className="md:whitespace-nowrap">© {new Date().getFullYear()} SiteClic · Votre site en un clic</p>
      </div>
    </footer>
  );
}
