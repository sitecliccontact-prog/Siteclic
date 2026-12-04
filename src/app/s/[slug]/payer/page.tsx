import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedSite } from "@/lib/site/published";
import { pageStyle } from "@/lib/site/page-colors";
import { PayForm } from "./PayForm";

/* Payer l'addition (code à scanner sur la table) et/ou laisser un pourboire à l'équipe. */

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ table?: string; merci?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  return { title: site ? `Payer · ${site.content.brand.name}` : "Payer", robots: { index: false } };
}

export default async function PayPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { table = "", merci } = await searchParams;
  const site = await getPublishedSite(slug);
  const c = site?.content;
  if (!site?.available || !c || !(c.payTable?.enabled || c.tips?.enabled)) notFound();
  const { col, display, body, fonts } = pageStyle(c);
  const t = table.replace(/[^\w -]/g, "").slice(0, 20);
  const bill = Boolean(c.payTable?.enabled);
  return (
    <main className={fonts} style={{ minHeight: "100dvh", background: col.bg, color: col.ink, fontFamily: `${body}, system-ui, sans-serif`, padding: "52px 20px 40px" }}>
      <div style={{ maxWidth: 440, margin: "0 auto" }}>
        <p style={{ letterSpacing: ".16em", textTransform: "uppercase", fontSize: 12, color: col.accent, margin: 0 }}>{c.brand.name}{t ? ` · Table ${t}` : ""}</p>
        {merci ? (
          <>
            <h1 style={{ fontFamily: `${display}, serif`, fontSize: 36, margin: "12px 0 8px" }}>Merci, c&apos;est réglé.</h1>
            <p style={{ color: col.muted }}>Votre reçu arrive par e-mail. Montrez cet écran à l&apos;équipe si besoin. À très bientôt !</p>
            <a href={`/s/${slug}`} style={{ display: "inline-block", marginTop: 18, color: col.accent }}>Voir notre site</a>
          </>
        ) : (
          <>
            <h1 style={{ fontFamily: `${display}, serif`, fontSize: 36, margin: "12px 0 8px" }}>{bill ? "Payer l'addition" : "Un pourboire pour l'équipe"}</h1>
            <p style={{ color: col.muted, marginTop: 0 }}>{bill ? "Entrez le montant de votre addition. Vous payez par carte, Apple Pay ou Google Pay, sans attendre." : c.tips?.text || "Merci ! Tout va à l'équipe."}</p>
            <PayForm slug={slug} table={t} bill={bill} tips={Boolean(c.tips?.enabled)} tipText={c.tips?.text ?? ""}
              colors={{ accent: col.accent, onAccent: col.onAccent, line: col.line, surface: col.surface, muted: col.muted }} />
          </>
        )}
      </div>
    </main>
  );
}
