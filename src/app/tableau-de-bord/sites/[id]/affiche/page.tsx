import type { Metadata } from "next";
import QRCode from "qrcode";
import { printSite } from "@/lib/site/print-site";
import { PosterEditor, type PosterIdea } from "./PosterEditor";

export const metadata: Metadata = { title: "Affiches et flyers · SiteClic" };
type Props = { params: Promise<{ id: string }> };

/** Affiches A4 et flyers A5 aux couleurs du site (soirée, promo, happy hour, nouveauté), prêts à imprimer. Option « Affiches et flyers ». */
export default async function PosterPage({ params }: Props) {
  const { id } = await params;
  const { content: c, theme, colors, base } = await printSite(id);
  const qr = base ? await QRCode.toString(base, { type: "svg", margin: 0, errorCorrectionLevel: "M" }) : "";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const day = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  // Idées toutes prêtes, tirées du site.
  const ideas: PosterIdea[] = [
    ...(c.events ?? []).filter((e) => e.date >= today).slice(0, 3).map((e) => ({ label: `Soirée : ${e.title}`, kicker: `${day(e.date)} · ${e.time.replace(":", "h")}`, title: e.title, text: [e.description, e.price].filter(Boolean).join(" · ") })),
    ...(c.promo?.title ? [{ label: `Offre : ${c.promo.title}`, kicker: "Offre du moment", title: c.promo.title, text: [c.promo.text, c.promo.code ? `Code ${c.promo.code}` : ""].filter(Boolean).join(" · ") }] : []),
    ...(c.happy?.enabled && c.happy.text ? [{ label: "Happy hour", kicker: `Happy hour · ${c.happy.from.replace(":", "h")} – ${c.happy.to.replace(":", "h")}`, title: c.happy.text, text: "" }] : []),
    ...(c.special?.text ? [{ label: "Menu du jour", kicker: c.special.title || "Menu du jour", title: c.special.text.split("\n")[0].slice(0, 60), text: c.special.text.split("\n").slice(1).join(" · ") }] : []),
    { label: "Nouveauté", kicker: "Nouveau", title: c.offer.categories[0]?.items[0]?.name ?? "Une nouveauté vous attend", text: c.offer.categories[0]?.items[0]?.description ?? "" },
  ];
  return (
    <PosterEditor id={id} brand={c.brand.name} tagline={c.brand.tagline} address={[c.contact.address, c.contact.phone].filter(Boolean).join(" · ")}
      photo={c.photos[0] ?? ""} qr={qr} ideas={ideas} fontClasses={theme.fontClasses}
      pal={{ bg: colors.bg, ink: colors.ink, muted: colors.muted, accent: colors.accent, onAccent: colors.onAccent, line: colors.line }}
      fonts={{ display: theme.display, body: theme.body, dw: String(theme.displayWeight), dt: String(theme.displayTracking) }} />
  );
}
