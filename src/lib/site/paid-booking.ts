import "server-only";
import { after } from "next/server";
import { createClient as createAnon } from "@supabase/supabase-js";
import { billingEnabled, stripe } from "@/lib/billing/stripe";
import { sendEmail } from "@/lib/email";
import { logIncident } from "@/lib/incidents";
import { BOOKING_FEE } from "@/lib/pricing";
import { notifyOwner, ownerReplyTo, serverKey, whenLabel } from "@/lib/push";
import { ownerActions, resaLink } from "@/lib/resa-links";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/config";
import type { BookingInput } from "./booking";
import { euros, payRule, refundText, type PayRule } from "./pay-rule";
import type { Published } from "./published";

/* « Faire payer la réservation » : pas payé = pas réservé.
   1. La place est tenue (statut « a_payer », invisible pour le commerçant) pendant que le client paie chez Stripe.
   2. Paiement réussi → la demande arrive chez le commerçant. Page fermée ou carte refusée → la place est libérée.
   L'état est TOUJOURS relu chez Stripe (settle) : ni le navigateur ni le signal reçu ne sont crus sur parole. */

export type PaidRow = {
  id: string; status: string; name: string; email: string; phone: string; day: string; time: string; people: number; table_label: string;
  pay_session: string | null; pay_mode: string; pay_amount: number; pay_account: string; pay_refund_hours: number; pay_refunded: number;
  created_at: string; slug: string; site: string; changed: boolean;
  content?: { brand?: { name?: string }; contact?: { phone?: string; address?: string; email?: string } } | null;
};

const HOLD_MINUTES = 31; // Stripe refuse moins de 30 minutes.
const db = () => createAnon(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });

export async function payRow(id: string, action: "voir" | "lier" | "paye" | "liberer" | "rembourse" = "voir", value = ""): Promise<PaidRow | null> {
  if (!serverKey() || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data, error } = await db().rpc("reservation_pay", { p_key: serverKey(), p_id: id, p_action: action, p_value: value });
  if (error) {
    // Texte SQL 34 pas encore lancé : aucune réservation payée ne peut exister, on se tait pour une simple lecture.
    if (action === "voir" && (error.code === "PGRST202" || error.code === "42883")) return null;
    throw new Error(`reservation_pay ${action} : ${error.message}`);
  }
  return (data as PaidRow | null) ?? null;
}

/** Règle et compte Stripe du restaurant s'il fait payer la réservation ET peut encaisser. Sinon null (réservation normale).
    Lance une erreur si Stripe est en panne : on ne laisse pas réserver gratuitement pour autant. */
export async function payingSite(site: Published | null): Promise<{ rule: PayRule; account: string } | null> {
  const rule = site ? payRule(site.content) : null;
  if (!site || !rule || !billingEnabled()) return null;
  const acct = await stripe().accounts.retrieve(site.content.booking!.pay!.account!).catch((e: { statusCode?: number }) => {
    if (e?.statusCode === 403 || e?.statusCode === 404) return null; // compte fermé ou débranché
    throw e;
  });
  return acct?.charges_enabled && acct.metadata?.user_id === site.ownerId ? { rule, account: acct.id } : null;
}

/** Libère les places jamais payées de ce site, et les essais précédents de ce client. Renvoie true si l'un d'eux était en fait payé. */
export async function clearPending(slug: string | null, phone: string | null = null, same?: { day: string; time: string }): Promise<boolean> {
  if (!billingEnabled() || !serverKey()) return false;
  const { data } = await db().rpc("reservation_pending", { p_key: serverKey(), p_slug: slug, p_phone: phone });
  let paid = false;
  for (const id of (data ?? []) as string[]) {
    const r = await settle(id, true).catch((e) => { console.error("Paiement à revérifier", e); return null; });
    if (r?.state === "paye" && r.row && same && r.row.phone === phone?.trim() && r.row.day === same.day && r.row.time === same.time) paid = true;
  }
  return paid;
}

/** Tient la place et ouvre la page de paiement Stripe. Lance une erreur si l'un des deux échoue (rien n'est alors réservé). */
export async function startPaid(origin: string, b: BookingInput & { email?: string }, brand: string, pay: { rule: PayRule; account: string }): Promise<string> {
  const { rule, account } = pay;
  const unit = Math.round(rule.perPerson * 100);
  const amount = unit * b.people;
  const { data: id, error } = await db().rpc("reservation_hold", {
    p_key: serverKey(), p_slug: b.slug, p_name: b.name, p_phone: b.phone, p_day: b.day, p_time: b.time, p_people: b.people, p_message: b.message,
    p_table: b.table ?? "", p_mode: rule.mode, p_amount: amount, p_account: account, p_hours: rule.refundHours,
  });
  if (error || typeof id !== "string") throw new Error(error?.message ?? "reservation_hold");
  try {
    const opts = { stripeAccount: account };
    const when = whenLabel(b.day, b.time);
    const back = (to: string) => `${origin}/api/reservation/paiement?r=${id}&retour=${to}`;
    const email = b.email?.includes("@") ? b.email : undefined;
    const common = {
      locale: "fr" as const, client_reference_id: id, metadata: { resa: id }, payment_method_types: ["card" as const],
      expires_at: Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60, success_url: back("ok"), cancel_url: back("annule"),
    };
    const session = rule.mode === "empreinte"
      ? await stripe().checkout.sessions.create({
        ...common, mode: "setup",
        customer: (await stripe().customers.create({ name: b.name, phone: b.phone, email }, opts)).id,
        setup_intent_data: { description: `Garantie de réservation ${brand} · ${b.people} pers., ${when}` },
        custom_text: { submit: { message: `Rien n'est débité. En cas d'absence sans prévenir, ${brand} pourra prélever ${rule.perPerson} € par personne.` } },
      }, opts)
      : await stripe().checkout.sessions.create({
        ...common, mode: "payment", customer_email: email,
        line_items: [{ quantity: b.people, price_data: { currency: "eur", unit_amount: unit, product_data: { name: `Réservation ${brand} · ${when}` } } }],
        payment_intent_data: { application_fee_amount: Math.round(amount * BOOKING_FEE), description: `Réservation ${brand} · ${b.people} pers., ${when}` },
        custom_text: { submit: { message: `Somme déduite de votre addition chez ${brand}. ${refundText(rule.refundHours)}` } },
      }, opts);
    if (!session.url) throw new Error("page de paiement sans adresse");
    await payRow(id, "lier", session.id);
    return session.url;
  } catch (e) {
    await payRow(id, "liberer").catch(() => null);
    throw e;
  }
}

/** Relit le paiement chez Stripe et met la réservation d'accord. cancel : le client renonce, on ferme aussi la page de paiement. */
export async function settle(id: string, cancel = false): Promise<{ state: "paye" | "attente" | "annule"; row: PaidRow | null }> {
  const row = await payRow(id);
  if (!row) return { state: "annule", row };
  if (row.status !== "a_payer") return { state: "paye", row };
  if (!row.pay_session) {
    // La page de paiement est en train de s'ouvrir ; après 35 minutes, elle ne s'ouvrira plus.
    if (Date.now() - Date.parse(row.created_at) < 35 * 60_000) return { state: "attente", row };
    await payRow(id, "liberer");
    return { state: "annule", row };
  }
  const opts = { stripeAccount: row.pay_account };
  const read = () => stripe().checkout.sessions.retrieve(row.pay_session!, {}, opts);
  let s = await read();
  if (cancel && s.status === "open") s = await stripe().checkout.sessions.expire(s.id, {}, opts).catch(read);
  if (s.status === "complete" && (s.mode === "setup" || s.payment_status === "paid")) {
    const done = await payRow(id, "paye", s.customer_details?.email ?? "");
    // « changed » n'est vrai qu'une fois, même si le client et Stripe arrivent en même temps : un seul message.
    if (done?.changed) after(() => tellPaid({ ...done, email: done.email || s.customer_details?.email || "" }));
    return { state: "paye", row: done };
  }
  if (s.status === "expired") {
    await payRow(id, "liberer");
    return { state: "annule", row };
  }
  return { state: "attente", row };
}

async function tellPaid(r: PaidRow) {
  const when = whenLabel(r.day, r.time);
  const brand = r.content?.brand?.name || r.site;
  const prepaid = r.pay_mode === "acompte";
  await notifyOwner(r.slug, {
    title: prepaid ? "Nouvelle réservation payée" : "Nouvelle réservation garantie",
    body: `${r.name}, ${r.people} pers., ${when}${r.table_label ? ` · table ${r.table_label}` : ""} · ${prepaid ? `${euros(r.pay_amount)} payés` : "carte enregistrée"}`,
    url: "/tableau-de-bord/reservations", tag: "reservation",
    links: await ownerActions(r.slug, r.phone, r.day, r.time),
  });
  if (!r.email.includes("@")) return;
  await sendEmail({
    to: r.email, fromName: brand, replyTo: await ownerReplyTo(r.slug, r.content?.contact?.email),
    subject: `${prepaid ? "Paiement reçu" : "Carte enregistrée"} : votre réservation chez ${brand}`,
    kicker: brand, title: prepaid ? "Votre paiement est bien reçu" : "Votre carte est bien enregistrée",
    lines: [
      `Bonjour ${r.name.split(" ")[0]},`,
      `Votre demande : ${r.people} personne${r.people > 1 ? "s" : ""}, ${when}. ${brand} vous envoie la confirmation très vite.`,
      ...(prepaid
        ? [`Payé : ${euros(r.pay_amount)}, à déduire de votre addition. ${refundText(r.pay_refund_hours)}`, `Si ${brand} ne peut pas vous recevoir, vous êtes remboursé en entier.`]
        : ["Rien n'a été débité."]),
    ],
    links: [{ label: "Annuler ma réservation", url: resaLink(r.id, "annulee") }],
    footer: `Vous recevez cet e-mail car vous avez réservé sur le site de ${brand}.`,
  });
}

/** Rend au client tout ce qu'il a payé d'avance. Renvoie les centimes rendus (0 = rien à rendre). Lance une erreur si Stripe refuse. */
export async function refundBooking(id: string): Promise<number> {
  const r = await payRow(id);
  if (!r || r.pay_mode !== "acompte" || r.status === "a_payer" || !r.pay_session || r.pay_refunded > 0) return 0;
  const opts = { stripeAccount: r.pay_account };
  try {
    const s = await stripe().checkout.sessions.retrieve(r.pay_session, {}, opts);
    const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
    if (!pi) return 0;
    await stripe().refunds.create({ payment_intent: pi, refund_application_fee: true }, { ...opts, idempotencyKey: `remboursement-${id}` })
      .catch((e: { code?: string }) => { if (e?.code !== "charge_already_refunded") throw e; });
    await payRow(id, "rembourse", String(r.pay_amount));
    return r.pay_amount;
  } catch (e) {
    await logIncident({ source: "paiement", message: "Remboursement d'une réservation impossible", slug: r.slug, detail: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}

/** Demande à Stripe de nous prévenir dès qu'un client a payé (même s'il ferme la page avant de revenir sur le site). */
export async function ensurePaymentSignal(origin: string) {
  const url = `${origin}/api/reservation/signal`;
  const list = await stripe().webhookEndpoints.list({ limit: 100 });
  if (list.data.some((w) => w.url === url)) return;
  await stripe().webhookEndpoints.create({ url, connect: true, enabled_events: ["checkout.session.completed", "checkout.session.expired"], description: "SiteClic : réservations payées d'avance" });
}
