import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedSite } from "@/lib/site/published";
import { pageStyle } from "@/lib/site/page-colors";
import { bookingEnabled, socialUrl } from "@/lib/site/schema";

/* Page « lien en bio » (Instagram, TikTok) : tous les liens utiles du commerce, aux couleurs du site. Incluse, sans IA. */

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  return site ? { title: { absolute: site.content.brand.name }, description: site.content.brand.tagline, alternates: { canonical: `/s/${slug}` } } : { title: "404" };
}

export default async function LinksPage({ params }: Props) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site?.available) notFound();
  const c = site.content;
  const { col, display, body, fonts } = pageStyle(c);
  const tel = c.contact.phone ? `tel:${c.contact.phone.replace(/[^\d+]/g, "")}` : "";
  const maps = c.contact.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.brand.name} ${c.contact.address}`)}` : "";
  const wa = (c.links?.whatsapp ?? "").replace(/[^\d]/g, "").replace(/^0/, "33");
  const site_ = `/s/${slug}`;
  const links = [
    c.appointments?.enabled ? { label: "Prendre rendez-vous", href: `${site_}#rendez-vous`, main: true } : null,
    bookingEnabled(c) ? { label: "Réserver une table", href: `${site_}#reserver`, main: true } : null,
    c.order?.enabled ? { label: "Commander à emporter", href: `${site_}#commander` } : null,
    c.cakes?.enabled ? { label: "Commander un gâteau", href: `${site_}#demande-gateau` } : null,
    c.stay?.enabled ? { label: "Réserver un séjour", href: `${site_}#sejour` } : null,
    c.quote?.enabled ? { label: "Demander un devis", href: `${site_}#demande-devis` } : null,
    c.offer.categories.length ? { label: c.offer.title || "La carte", href: `${site_}#offre` } : null,
    (c.events ?? []).length ? { label: "Nos soirées et événements", href: `${site_}#evenements` } : null,
    c.gift?.enabled ? { label: "Offrir une carte cadeau", href: `${site_}#cadeau` } : null,
    { label: "Notre site", href: site_ },
    maps ? { label: "Itinéraire", href: maps } : null,
    tel ? { label: `Appeler · ${c.contact.phone}`, href: tel } : null,
    wa.length > 8 ? { label: "WhatsApp", href: `https://wa.me/${wa}` } : null,
    socialUrl("instagram", c.links?.instagram) ? { label: "Instagram", href: socialUrl("instagram", c.links?.instagram)! } : null,
    socialUrl("facebook", c.links?.facebook) ? { label: "Facebook", href: socialUrl("facebook", c.links?.facebook)! } : null,
  ].filter(Boolean) as { label: string; href: string; main?: boolean }[];

  return (
    <main className={fonts} style={{ minHeight: "100dvh", background: col.bg, color: col.ink, fontFamily: `${body}, system-ui, sans-serif`, padding: "56px 20px 40px" }}>
      <div style={{ maxWidth: 440, margin: "0 auto", textAlign: "center" }}>
        {c.photos[0] && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photos[0]} alt="" referrerPolicy="no-referrer" style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover", border: `2px solid ${col.accent}` }} />
        )}
        <h1 style={{ fontFamily: `${display}, serif`, fontSize: 34, margin: "18px 0 6px", letterSpacing: "-0.01em" }}>{c.brand.name}</h1>
        <p style={{ color: col.muted, margin: 0 }}>{c.brand.tagline}</p>
        <nav style={{ display: "grid", gap: 12, marginTop: 30 }}>
          {links.map((l) => (
            <a key={l.label} href={l.href} style={{
              display: "block", padding: "16px 20px", borderRadius: 999, textDecoration: "none", fontWeight: 600,
              background: l.main ? col.accent : col.surface, color: l.main ? col.onAccent : col.ink, border: `1px solid ${l.main ? col.accent : col.line}`,
            }}>{l.label}</a>
          ))}
        </nav>
        <p style={{ marginTop: 36, fontSize: 12, color: col.muted }}>{c.contact.address}</p>
      </div>
    </main>
  );
}
