import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { SHOWCASES, showcaseBySlug } from "@/lib/site/showcase";

// Essai de mise en page « devanture » (local) : mêmes contenus, nouvelle présentation.
export const dynamicParams = false;
export const metadata = { robots: { index: false } };
export const generateStaticParams = () => SHOWCASES.map((s) => ({ slug: s.slug }));

const pexels = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1800`;
/** Ordre des photos pour l'essai (les deux photos supprimées de Pexels sont retirées). */
const PHOTOS: Record<string, number[]> = {
  "bistrot-lumen": [11213250, 20169774, 34173962, 32505235, 38550036],
  "maison-avelline": [7966005, 28826563, 41466138, 3341067, 2097522],
  "atelier-ondine": [7750124, 9146943, 14564860, 7195805, 7750108],
};

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = showcaseBySlug(slug);
  if (!s) notFound();
  return <SiteRenderer design="devanture" content={{ ...s.content, photos: (PHOTOS[slug] ?? []).map(pexels) }} />;
}
