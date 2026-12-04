import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedSite } from "@/lib/site/published";
import { pageStyle } from "@/lib/site/page-colors";
import { FeedbackForm } from "./FeedbackForm";

/* Avis privé de satisfaction : page ouverte en scannant le code posé sur la table. */

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  return { title: site ? `Votre avis · ${site.content.brand.name}` : "Votre avis", robots: { index: false } };
}

export default async function FeedbackPage({ params }: Props) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site?.available || !site.content.feedback?.enabled) notFound();
  const c = site.content;
  const { col, display, body, fonts } = pageStyle(c);
  const google = c.reviews?.googleUrl && /^https:\/\//.test(c.reviews.googleUrl) ? c.reviews.googleUrl : "";
  return (
    <main className={fonts} style={{ minHeight: "100dvh", background: col.bg, color: col.ink, fontFamily: `${body}, system-ui, sans-serif`, padding: "56px 20px" }}>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>
        <p style={{ letterSpacing: ".16em", textTransform: "uppercase", fontSize: 12, color: col.accent, margin: 0 }}>{c.brand.name}</p>
        <h1 style={{ fontFamily: `${display}, serif`, fontSize: 34, margin: "10px 0 8px" }}>Comment s&apos;est passée votre visite ?</h1>
        <p style={{ color: col.muted, marginTop: 0 }}>Votre avis va directement à l&apos;équipe. Merci, ça nous aide à faire encore mieux.</p>
        <FeedbackForm slug={slug} google={google} colors={{ accent: col.accent, onAccent: col.onAccent, line: col.line, surface: col.surface, muted: col.muted }} />
      </div>
    </main>
  );
}
