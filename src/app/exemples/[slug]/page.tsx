import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { SHOWCASES, showcaseBySlug } from "@/lib/site/showcase";

// Sites d'exemple de l'accueil : commerces fictifs, pages fixes (aucune base de données, aucune IA).
export const dynamicParams = false;
export function generateStaticParams() {
  return SHOWCASES.map((s) => ({ slug: s.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = showcaseBySlug((await params).slug);
  if (!s) return {};
  return {
    title: { absolute: `${s.content.brand.name} · Exemple de site SiteClic` },
    description: s.content.seo.description,
    robots: { index: false },
  };
}

export default async function ExamplePage({ params }: Props) {
  const s = showcaseBySlug((await params).slug);
  if (!s) notFound();
  return (
    <>
      <div className="flex items-center justify-between gap-3 bg-[#0b0b0d] px-4 py-2.5 text-[13px] text-white/80">
        <p className="min-w-0 truncate">
          <span className="mr-2 rounded-full bg-[#ff5b1f] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-onclic">Exemple fictif</span>
          <span className="hidden sm:inline">Site créé avec SiteClic</span>
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/#exemples" className="hidden hover:text-white sm:inline">Autres exemples</Link>
          <Link href="/inscription" className="rounded-full bg-white px-3 py-1 font-medium text-[#0b0b0d]">Créer le mien</Link>
        </div>
      </div>
      <SiteRenderer content={s.content} />
    </>
  );
}
