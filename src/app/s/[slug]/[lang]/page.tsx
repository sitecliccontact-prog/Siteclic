import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HtmlLang } from "@/components/site/HtmlLang";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { EXTRA_LANGS, type ExtraLang } from "@/lib/site/i18n";
import { getPublishedSite } from "@/lib/site/published";
import { translatedContent } from "@/lib/site/translate";

/* Site en espagnol, allemand ou italien (option « Espagnol, allemand, italien »). L'anglais a sa propre page (/en). */

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string; lang: string }> };
const LOCALE: Record<ExtraLang, string> = { es: "es_ES", de: "de_DE", it: "it_IT" };
const isExtra = (l: string): l is ExtraLang => (EXTRA_LANGS as readonly string[]).includes(l);

async function load(slug: string, lang: string) {
  if (!isExtra(lang)) return null;
  const site = await getPublishedSite(slug);
  return site?.available ? translatedContent(site.content, lang) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lang } = await params;
  const c = await load(slug, lang);
  if (!c || !isExtra(lang)) return { title: "404", robots: { index: false } };
  return {
    title: { absolute: c.seo.title || c.brand.name },
    description: c.seo.description || c.hero.subtitle,
    alternates: { canonical: `/s/${slug}/${lang}`, languages: { fr: `/s/${slug}` } },
    openGraph: { title: c.seo.title || c.brand.name, description: c.seo.description, type: "website", locale: LOCALE[lang], siteName: c.brand.name, images: c.photos[0] ? [c.photos[0]] : undefined },
  };
}

export default async function TranslatedSite({ params }: Props) {
  const { slug, lang } = await params;
  const c = await load(slug, lang);
  if (!c || !isExtra(lang)) notFound();
  return <><HtmlLang lang={lang} /><SiteRenderer content={c} credit slug={slug} lang={lang} /></>;
}
