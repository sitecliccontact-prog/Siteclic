import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { billingEnabled, stripe } from "@/lib/billing/stripe";
import { ownerReplyTo, serverKey } from "@/lib/push";
import { clearPending } from "@/lib/site/paid-booking";
import { getPublishedSite } from "@/lib/site/published";
import { APP_URL, emailEnabled, sendEmail } from "@/lib/email";
import { sendSms } from "@/lib/sms";
import { optoutUrl } from "@/lib/optout";
import { logIncident } from "@/lib/incidents";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";

/* Envois automatiques du jour, appelés par Vercel chaque fin d'après-midi (voir vercel.json) :
   - rappels de la veille (réservations, rendez-vous, événements) par e-mail, ou SMS si l'option est prise ;
   - cadeaux d'anniversaire ;
   - relance des clients qu'on n'a pas revus depuis quelques mois.
   Chaque envoi est noté dans la base : un appel en trop ne renvoie rien. */

export const dynamic = "force-dynamic";
export const maxDuration = 300;

type Row = { kind: "rappel" | "anniversaire" | "relance"; channel: "email" | "sms"; contact: string; name: string; brand: string; slug: string; day: string; time: string; people: number; service: string; offer: string };

const first = (n: string) => n.trim().split(/\s+/)[0] ?? "";
const hour = (t: string) => t.replace(":", "h");
/* Jury-500 n°290 : un vrai lien « Me désinscrire » en 1 clic (obligatoire, et Gmail classe en spam sans). */
const FOOTER = "Vous recevez ce message car vous avez réservé ou vous êtes inscrit sur ce site.";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const db = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  // Effacement automatique des vieilles données (texte SQL 29) : réservations passées depuis plus d'1 an,
  // journal des erreurs de plus de 90 jours. Si le texte SQL n'est pas encore lancé, rien ne se passe.
  const { data: purged } = await db.rpc("purge_old_data", { p_key: serverKey() }).then((r) => r, () => ({ data: null }));
  // Réservations à payer restées en suspens : payées → transmises au commerçant, jamais payées → effacées.
  await clearPending(null).catch((e) => console.error("Paiements en suspens", e));
  const { data, error } = await db.rpc("daily_due", { p_key: serverKey() });
  if (error) {
    console.error("Envois du jour", error);
    await logIncident({ source: "serveur", message: `Envois du jour impossibles (${error.code ?? "?"})`, path: "/api/cron/quotidien", detail: error.message });
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  // Adresses qui se sont désinscrites de ce commerce (SQL 31 ; sans lui, la liste est vide).
  const { data: outs } = await db.rpc("email_optout_list", { p_key: serverKey() }).then((x) => x, () => ({ data: null }));
  const optedOut = new Set(((outs ?? []) as { email: string; slug: string }[]).map((o) => `${o.email}|${o.slug}`));
  const rows = ((data ?? []) as Row[]).filter((r) => r.channel !== "email" || !optedOut.has(`${r.contact.toLowerCase()}|${r.slug}`));
  let sent = 0;
  // Jury-500 n°291 : les réponses des clients arrivent chez le commerçant.
  const replies = new Map<string, string | undefined>();
  const replyOf = async (slug: string) => {
    if (!replies.has(slug)) replies.set(slug, await ownerReplyTo(slug, (await getPublishedSite(slug).catch(() => null))?.content.contact.email));
    return replies.get(slug);
  };
  for (const r of rows) {
    const site = `${APP_URL}/s/${r.slug}`;
    const replyTo = r.channel === "email" ? await replyOf(r.slug) : undefined;
    if (r.kind === "rappel") {
      const what = r.service ? `${r.service}` : r.people > 1 ? `table pour ${r.people}` : "votre réservation";
      if (r.channel === "sms") {
        if (await sendSms(r.contact, `Bonjour ${first(r.name)}, petit rappel : ${r.brand} vous attend demain à ${hour(r.time)} (${what}). Un empêchement ? Merci de nous prévenir.`)) sent++;
      } else if (emailEnabled()) {
        if (await sendEmail({
          to: r.contact, subject: `À demain chez ${r.brand} !`, fromName: r.brand, kicker: r.brand, title: `À demain, ${first(r.name)} !`,
          lines: [`Petit rappel : nous vous attendons demain à ${hour(r.time)} (${what}).`, "Un empêchement ? Merci de nous prévenir, la place pourra profiter à quelqu'un d'autre."],
          cta: { label: "Voir l'adresse et les horaires", url: `${site}#infos` }, footer: FOOTER, replyTo, unsubscribe: optoutUrl(r.contact, r.slug),
        })) sent++;
      }
    } else if (r.kind === "anniversaire" && emailEnabled()) {
      if (await sendEmail({
        to: r.contact, subject: `Joyeux anniversaire de la part de ${r.brand} 🎂`, fromName: r.brand, kicker: r.brand, title: "Joyeux anniversaire !",
        lines: [`Toute l'équipe de ${r.brand} vous souhaite une très belle journée.`, r.offer ? `Pour fêter ça : ${r.offer}. Montrez simplement cet e-mail.` : "Passez nous voir, on sera ravis de fêter ça avec vous."],
        cta: { label: `Venir chez ${r.brand}`, url: site }, footer: FOOTER, replyTo, unsubscribe: optoutUrl(r.contact, r.slug),
      })) sent++;
    } else if (r.kind === "relance" && emailEnabled()) {
      if (await sendEmail({
        to: r.contact, subject: `Vous nous manquez, ${first(r.name) || "à bientôt"} !`, fromName: r.brand, kicker: r.brand, title: "Ça fait un moment !",
        lines: [`Bonjour ${first(r.name)}, cela fait quelque temps qu'on ne vous a pas vu chez ${r.brand}.`, r.offer ? `Pour vous faire revenir : ${r.offer}. Montrez simplement cet e-mail.` : "On serait très contents de vous revoir."],
        cta: { label: "Réserver", url: `${site}#reserver` }, footer: FOOTER, replyTo, unsubscribe: optoutUrl(r.contact, r.slug),
      })) sent++;
    }
  }
  const refused = await warnRefusedPayments().catch((e) => { console.error("Paiements refusés", e); return 0; });
  return NextResponse.json({ ok: true, refused, due: rows.length, sent, efface: Array.isArray(purged) ? purged[0] : null });
}

/** Jury 29/12 n°2 : le paiement d'un abonnement a été refusé → un e-mail au commerçant (un seul par facture). */
async function warnRefusedPayments() {
  if (!billingEnabled() || !emailEnabled()) return 0;
  let n = 0;
  for await (const sub of stripe().subscriptions.list({ status: "past_due", limit: 100, expand: ["data.customer"] })) {
    const invoice = typeof sub.latest_invoice === "string" ? sub.latest_invoice : sub.latest_invoice?.id ?? "";
    const customer = sub.customer;
    if (!invoice || sub.metadata?.refus_prevenu === invoice || typeof customer === "string" || customer.deleted || !customer.email) continue;
    if (await sendEmail({
      to: customer.email, subject: "Votre paiement SiteClic n'est pas passé", title: "Votre paiement n'est pas passé.",
      lines: [
        "Votre banque a refusé le dernier paiement de votre formule SiteClic. Cela arrive souvent quand une carte a expiré.",
        "Votre site reste en ligne pour le moment. Mettez votre carte à jour pour qu'il ne s'arrête pas.",
      ],
      cta: { label: "Mettre ma carte à jour", url: `${APP_URL}/abonnement` },
    })) {
      await stripe().subscriptions.update(sub.id, { metadata: { ...sub.metadata, refus_prevenu: invoice } });
      n++;
    }
  }
  return n;
}
