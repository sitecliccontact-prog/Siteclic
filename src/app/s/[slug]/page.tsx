import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { getPublishedSite } from "@/lib/site/published";
import { faqItems } from "@/lib/site/schema";
import { formatPhone } from "@/lib/site/phone-format";
import { businessJsonLd, ldJson } from "@/lib/site/structured";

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
  if (!site.available) return <Unavailable name={content.brand.name} phone={content.contact.phone} address={content.contact.address} />;

  const jsonLd = businessJsonLd(content, `https://siteclic.vercel.app/s/${slug}`);

  const faq = faqItems(content);
  const faqLd = faq.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  } : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(jsonLd)} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(faqLd)} />}
      <SiteRenderer content={content} credit slug={slug} />
    </>
  );
}

/** Affiché quand l'abonnement du commerçant est terminé. */
function Unavailable({ name, phone, address }: { name: string; phone?: string; address?: string }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#0b0b0d] px-6 text-center text-[#f5f4f0]">
      <div>
        <p className="font-display text-3xl font-bold tracking-tight">{name}</p>
        <p className="mt-3 text-white/60">Ce site est en pause. Les commandes et les réservations en ligne sont coupées pour le moment.</p>
        {(phone || address) && <p className="mt-2 text-white/60">Pour commander ou réserver, contactez-nous directement :</p>}
        {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="mt-6 inline-block rounded-full bg-[#f5f4f0] px-7 py-3.5 text-lg font-semibold text-[#0b0b0d]">{formatPhone(phone)}</a>}
        {address && <p className="mt-5"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`)}`} className="text-white/80 underline underline-offset-4">{address}</a></p>}
      </div>
    </main>
  );
}
