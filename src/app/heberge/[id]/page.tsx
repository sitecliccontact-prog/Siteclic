import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { parseStoredContent } from "@/lib/site/schema";
import { createClient } from "@/lib/supabase/server";

/* Version « hébergée chez le client » du site en ligne, lue par « Héberger mon site moi-même » pour fabriquer
   la page envoyée sur le compte Netlify du client. Réservée au propriétaire du site (sinon : page introuvable). */

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

async function load(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("sites").select("slug, published_content").eq("id", id).maybeSingle();
  const content = parseStoredContent(data?.published_content);
  return content && data?.slug ? { content, slug: data.slug as string } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await load((await params).id);
  if (!site) return { title: "Site introuvable", robots: { index: false } };
  const { content } = site;
  const title = content.seo.title || content.brand.name;
  const description = content.seo.description || content.hero.subtitle;
  const image = content.photos[0];
  return {
    title: { absolute: title },
    description,
    openGraph: { title, description, type: "website", locale: "fr_FR", siteName: content.brand.name, images: image ? [image] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title, description },
  };
}

export default async function HostedVersion({ params }: Props) {
  const site = await load((await params).id);
  if (!site) notFound();
  const { content, slug } = site;
  // Page envoyée chez Netlify : le lien des mentions légales doit pointer vers SiteClic.
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host") ?? "siteclic.vercel.app"}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: content.brand.name,
    description: content.seo.description || content.hero.subtitle,
    address: content.contact.address || undefined,
    telephone: content.contact.phone || undefined,
    email: content.contact.email || undefined,
    openingHours: content.hours.length ? content.hours.map((h) => `${h.days} ${h.time}`).join(" ; ") : undefined,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SiteRenderer content={content} credit slug={slug} legalHref={`${origin}/s/${slug}/mentions-legales`} />
    </>
  );
}
