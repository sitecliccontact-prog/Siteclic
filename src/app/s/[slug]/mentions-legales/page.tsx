import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LEGAL } from "@/lib/legal";
import { formatPhone } from "@/lib/site/phone-format";
import { getPublishedSite } from "@/lib/site/published";
import { pageStyle } from "@/lib/site/page-colors";
import { bookingEnabled, type SiteContent } from "@/lib/site/schema";

/* Mentions légales et confidentialité du site d'un commerçant (obligatoires en France, loi LCEN et RGPD).
   Écrites automatiquement à partir des infos du site et de l'entreprise trouvée dans l'annuaire officiel à la mise en ligne.
   Incluses pour tous les sites, sans option ni IA. */

export const revalidate = 3600;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  return { title: site ? `Mentions légales · ${site.content.brand.name}` : "Mentions légales", robots: { index: false } };
}

/** Ce que le site collecte vraiment, d'après les options activées (pour la page confidentialité). */
function collected(c: SiteContent) {
  const l: string[] = [];
  if (bookingEnabled(c) || c.appointments?.enabled || (c.events ?? []).length) l.push("vos réservations et rendez-vous (nom, téléphone, e-mail facultatif, date, nombre de personnes)");
  if (c.order?.enabled || c.shop?.enabled || c.cakes?.enabled) l.push("vos commandes (nom, téléphone, adresse de livraison s'il y a lieu)");
  if (c.groups?.enabled || c.quote?.enabled || c.stay?.enabled || c.plans?.enabled) l.push("vos demandes de devis, de séjour ou d'abonnement");
  if (c.newsletter?.enabled || c.wheel?.enabled || c.birthday?.enabled) l.push("votre e-mail ou téléphone si vous vous inscrivez aux nouvelles (et votre jour d'anniversaire si vous le donnez)");
  if (c.jobs?.enabled) l.push("votre candidature si vous postulez");
  if (c.feedback?.enabled || c.askReviews) l.push("vos avis et idées, si vous en laissez");
  if (c.assistant?.enabled) l.push("vos messages à l'assistant de réservation");
  return l;
}

export default async function LegalPage({ params }: Props) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site?.available) notFound();
  const c = site.content;
  const g = c.legal;
  const { col, display, body, fonts } = pageStyle(c);
  const owner = g?.company || c.brand.name;
  const data = collected(c);
  const paid = Boolean(c.order?.online || c.gift?.enabled || c.booking?.pay?.mode === "empreinte" || c.booking?.pay?.mode === "acompte");
  const h2 = { fontFamily: `${display}, serif`, fontSize: 22, margin: "34px 0 10px" };
  const p = { margin: "6px 0", lineHeight: 1.65, color: col.ink };
  const muted = { ...p, color: col.muted };
  return (
    <main className={fonts} style={{ minHeight: "100dvh", background: col.bg, color: col.ink, fontFamily: `${body}, system-ui, sans-serif`, padding: "56px 20px 64px" }}>
      <article style={{ maxWidth: 680, margin: "0 auto", fontSize: 15 }}>
        <a href={`/s/${slug}`} style={{ color: col.accent, fontSize: 14 }}>← {c.brand.name}</a>
        <h1 style={{ fontFamily: `${display}, serif`, fontSize: 38, margin: "18px 0 0", letterSpacing: "-0.01em" }}>Mentions légales</h1>

        <h2 style={h2}>Éditeur du site</h2>
        <p style={p}><b>{owner}</b>{g?.form ? `, ${g.form}` : ""}</p>
        {g?.siret && <p style={p}>SIRET : {g.siret.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4")}</p>}
        <p style={p}>Adresse : {g?.address || c.contact.address || "—"}</p>
        {c.contact.phone && <p style={p}>Téléphone : {formatPhone(c.contact.phone)}</p>}
        {c.contact.email && <p style={p}>E-mail : {c.contact.email}</p>}
        <p style={p}>Responsable de la publication : {g?.director || owner}</p>

        <h2 style={h2}>Prestataire technique et hébergement</h2>
        {/* Jury-500 n°499 : SiteClic cité comme prestataire technique, avec son contact pour les questions techniques. */}
        <p style={p}>Site réalisé et maintenu avec {LEGAL.brand}, prestataire technique de {owner}. Pour une question technique sur ce site : {LEGAL.email}.</p>
        <p style={p}>Hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com). Données stockées chez Supabase, serveurs situés dans l&apos;Union européenne.</p>

        <h2 style={h2}>Vos données personnelles</h2>
        {data.length ? (
          <>
            <p style={p}>Ce site recueille seulement ce qui est nécessaire pour vous répondre :</p>
            <ul style={{ margin: "8px 0", paddingLeft: 20, lineHeight: 1.65 }}>{data.map((d) => <li key={d}>{d}</li>)}</ul>
            <p style={p}>Ces informations servent uniquement à {owner} pour traiter votre demande et, si vous l&apos;avez accepté, vous envoyer ses nouvelles. Elles ne sont jamais vendues ni données à d&apos;autres entreprises.</p>
            <p style={p}>Durée de conservation : réservations, rendez-vous et commandes sont effacés automatiquement 1 an après leur date ; une inscription aux nouvelles est gardée jusqu&apos;à ce que vous vous désinscriviez (lien en bas de chaque e-mail).</p>
          </>
        ) : (
          <p style={p}>Ce site ne vous demande aucune donnée personnelle.</p>
        )}
        {paid && <p style={p}>Les paiements sont traités par Stripe. {owner} ne voit jamais votre numéro de carte.</p>}
        <p style={p}>Vous pouvez à tout moment demander à voir, corriger ou effacer vos données, ou vous désinscrire des nouvelles : {c.contact.email ? <>écrivez à {c.contact.email}</> : c.contact.phone ? <>appelez le {c.contact.phone}</> : "contactez-nous"}. Si vous pensez que vos droits ne sont pas respectés, vous pouvez vous adresser à la CNIL (cnil.fr).</p>

        <h2 style={h2}>Cookies</h2>
        <p style={p}>Ce site n&apos;utilise aucun cookie publicitaire ni de suivi. Le nombre de visites est compté de façon anonyme, sans cookie. Seuls des éléments techniques indispensables peuvent être gardés sur votre appareil (par exemple votre carte de fidélité), c&apos;est pourquoi aucun bandeau ne vous est demandé.</p>
        {c.contact.address && <p style={p}>Le plan affiché sur le site est fourni par Google Maps, qui applique ses propres règles de confidentialité (policies.google.com).</p>}

        <h2 style={h2}>Propriété</h2>
        <p style={p}>Les textes, photos et logos de ce site appartiennent à {owner}. Merci de ne pas les reprendre sans autorisation.</p>

        <p style={{ ...muted, marginTop: 40, fontSize: 12 }}>Dernière mise à jour automatique : {new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" })}.</p>
      </article>
    </main>
  );
}
