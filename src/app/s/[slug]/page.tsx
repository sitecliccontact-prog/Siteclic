import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { getPublishedSite } from "@/lib/site/published";
import { faqItems, socialUrl } from "@/lib/site/schema";

// La page est gardée en mémoire et rafraîchie dès que le client publie une modification.
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) return { title: "Site introuvable", robots: { index: false } };
  const { content } = site;
  if (!site.available) return { title: content.brand.name, robots: { index: false } };
  const title = content.seo.title || content.brand.name;
  const description = content.seo.description || content.hero.subtitle;
  return {
    title: { absolute: title },
    description,
    applicationName: content.brand.name,
    appleWebApp: { title: content.brand.name },
    alternates: { canonical: `/s/${slug}` },
    openGraph: { title, description, type: "website", locale: "fr_FR", siteName: content.brand.name },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublishedSite({ params }: Props) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) notFound();
  const { content } = site;
  if (!site.available) return <Unavailable name={content.brand.name} />;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: content.brand.name,
    description: content.seo.description || content.hero.subtitle,
    address: content.contact.address || undefined,
    telephone: content.contact.phone || undefined,
    email: content.contact.email || undefined,
    image: content.photos[0] || undefined,
    url: `https://siteclic.vercel.app/s/${slug}`,
    sameAs: [socialUrl("instagram", content.links?.instagram), socialUrl("facebook", content.links?.facebook)].filter(Boolean),
    openingHours: content.hours.length ? content.hours.map((h) => `${h.days} ${h.time}`).join(" ; ") : undefined,
    // Option « Bien sortir sur Google » : mots-clés et ville travaillés par l'IA.
    keywords: content.seoLocal?.keywords.length ? content.seoLocal.keywords.join(", ") : undefined,
    areaServed: content.seoLocal?.city || undefined,
  };

  const faq = faqItems(content);
  const faqLd = faq.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  } : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, "\\u003c") }} />}
      <SiteRenderer content={content} credit slug={slug} />
    </>
  );
}

/** Affiché quand l'abonnement du commerçant est terminé. */
function Unavailable({ name }: { name: string }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#0b0b0d] px-6 text-center text-[#f5f4f0]">
      <div>
        <p className="font-display text-3xl font-bold tracking-tight">{name}</p>
        <p className="mt-3 text-white/60">Ce site est momentanément indisponible.</p>
      </div>
    </main>
  );
}
