import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getPublishedSite } from "@/lib/site/published";
import { pageStyle } from "@/lib/site/page-colors";
import { promoLive, specialIsFresh } from "@/lib/site/schema";
import { Slides, type Slide } from "./Slides";

/* Écran en vitrine (option 5 €/mois) : à ouvrir sur la télé de la boutique (navigateur de la télé, ou clé HDMI).
   Les infos défilent en grand et se mettent à jour toutes seules. */

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  return { title: site ? `${site.content.brand.name} · écran` : "Écran", robots: { index: false } };
}

export default async function ScreenPage({ params }: Props) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site?.available || !site.content.screen?.enabled) notFound();
  const c = site.content;
  const { col, display, body, fonts } = pageStyle(c);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "siteclic.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const qr = await QRCode.toDataURL(`${proto}://${host}/s/${slug}`, { margin: 1, width: 360, color: { dark: col.ink, light: col.bg } });

  const slides: Slide[] = [];
  if (specialIsFresh(c) && c.special) slides.push({ kicker: "Aujourd'hui", title: c.special.title, lines: c.special.text.split(/\n+/).filter((l) => l.trim()).slice(0, 8) });
  const promo = promoLive(c, today);
  if (promo) slides.push({ kicker: "Offre du moment", title: promo.title, lines: [promo.text, promo.code ? `Code : ${promo.code}` : ""].filter(Boolean) });
  if (c.happy?.enabled && c.happy.text) slides.push({ kicker: `Happy hour · ${c.happy.from.replace(":", "h")} – ${c.happy.to.replace(":", "h")}`, title: c.happy.text, lines: [] });
  for (const cat of c.offer.categories.filter((k) => k.items.length).slice(0, 4)) {
    slides.push({ kicker: c.offer.title, title: cat.name, lines: cat.items.slice(0, 7).map((i) => `${i.name}${i.price ? `  ·  ${i.price}` : ""}`) });
  }
  for (const e of (c.events ?? []).filter((x) => x.date >= today).slice(0, 2)) {
    slides.push({ kicker: "À l'agenda", title: e.title, lines: [`${e.date.split("-").reverse().join("/")} à ${e.time.replace(":", "h")}`, e.price, e.description].filter(Boolean) });
  }
  if (!slides.length) slides.push({ kicker: c.hero.eyebrow, title: c.hero.title, lines: [c.hero.subtitle] });

  return (
    <main className={fonts} style={{ position: "fixed", inset: 0, background: c.photos[0] ? "#000" : col.bg, color: col.ink, fontFamily: `${body}, system-ui, sans-serif`, overflow: "hidden" }}>
      {/* Rechargement toutes les 5 minutes : le menu du jour et les prix restent à jour. */}
      <meta httpEquiv="refresh" content="300" />
      <Slides slides={slides} brand={c.brand.name} qr={qr} photo={c.photos[0] ?? ""} colors={{ bg: col.bg, ink: col.ink, accent: col.accent, muted: col.muted }} display={display} />
    </main>
  );
}
