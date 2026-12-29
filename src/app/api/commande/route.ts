import { after, NextResponse } from "next/server";
import { notifyOwner } from "@/lib/push";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { ownerReplyTo } from "@/lib/push";
import { allow, HOUR, visitorKey } from "@/lib/rate";
import { pickupDay, rangesLabel, rangesOn } from "@/lib/site/open-now";
import { realPhone } from "@/lib/site/phone-check";
import { shopAccount } from "@/lib/billing/shop";
import { stripe } from "@/lib/billing/stripe";
import { BOOKING_FEE } from "@/lib/pricing";
import { getPublishedSite } from "@/lib/site/published";
import { closedOn, priceCents } from "@/lib/site/schema";
import { BASE_INFO, PIZZA_BASES, PIZZA_TOPPINGS, TOPPING_INFO } from "@/lib/site/pizza";
import { KINDS, itemOf, variantOf } from "@/lib/site/compose";
import { createClient } from "@/lib/supabase/server";

/* Commande à emporter depuis le site d'un restaurant. Les prix sont relus sur la carte publiée (jamais ceux du navigateur). */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(30).refine(realPhone),
  pickup: z.string().regex(/^[0-2]\d:[0-5]\d$/),
  note: z.string().trim().max(300).default(""),
  items: z.array(z.object({ key: z.string().regex(/^(p|\d{1,2})-\d{1,3}$/), qty: z.number().int().min(1).max(20) })).max(40).default([]),
  /** Option « Compose ta pizza » : base + ingrédients choisis (prix relus sur les réglages publiés). */
  pizzas: z.array(z.object({ base: z.enum(PIZZA_BASES), toppings: z.array(z.enum(PIZZA_TOPPINGS)).max(12), qty: z.number().int().min(1).max(10) })).max(8).default([]),
  /** Option « Compose ton… » : les choix (ids du catalogue), relus sur les réglages publiés. */
  composes: z.array(z.object({ picks: z.array(z.string().max(30)).max(30), qty: z.number().int().min(1).max(10), message: z.string().trim().max(40).default("") })).max(6).default([]),
  /** Jour de retrait ou de rendez-vous (gâteau, bouquet, coupe). */
  day: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).default(""),
  /** Boutique : retrait ou livraison (avec adresse). */
  /** Facultatif : pour recevoir le récapitulatif de sa commande. */
  email: z.string().trim().max(120).default(""),
  delivery: z.boolean().default(false),
  address: z.string().trim().max(200).default(""),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifiez votre nom, votre téléphone et l'heure de retrait." }, { status: 400 });
  const b = parsed.data;
  const site = await getPublishedSite(b.slug);
  const shop = site?.content.shop?.enabled ? site.content.shop : null;
  const fromShop = b.items.some((i) => i.key.startsWith("p-"));
  const pizza = site?.content.pizza?.enabled ? site.content.pizza : null;
  const compose = site?.content.compose?.enabled ? site.content.compose : null;
  const fromCompose = b.composes.length > 0;
  const fromPizza = b.pizzas.length > 0;
  const custom = fromPizza || fromCompose;
  if (!b.items.length && !custom) return NextResponse.json({ error: "Choisissez au moins un plat." }, { status: 400 });
  if (fromPizza && (b.items.length || fromCompose || !pizza)) return NextResponse.json({ error: "La commande en ligne n'est pas disponible." }, { status: 404 });
  if (fromCompose && (b.items.length || !compose)) return NextResponse.json({ error: "La commande en ligne n'est pas disponible." }, { status: 404 });
  if (!site?.available || (!custom && (fromShop ? !shop : !site.content.order?.enabled))) return NextResponse.json({ error: "La commande en ligne n'est pas disponible." }, { status: 404 });
  // Jury 29/12 n°3 : l'heure de retrait doit tomber pendant les horaires d'ouverture (aujourd'hui, ou le prochain jour ouvert).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const { hours, specialHours } = site.content;
  const closedDay = (d: string) => Boolean(closedOn(site.content, d));
  const slot = b.day || b.delivery ? undefined : pickupDay(hours, specialHours, b.pickup, fromShop ? 7 : 1, closedDay);
  if (slot === null && !closedDay(today)) {
    const r = rangesOn(hours, specialHours, today);
    return NextResponse.json({ error: r?.length ? `Nous sommes fermés à cette heure-là. Aujourd'hui, retrait possible : ${rangesLabel(r)}.` : "Nous sommes fermés à cette heure-là. Choisissez une autre heure." }, { status: 409 });
  }
  if (b.day && !b.delivery) {
    const r = rangesOn(hours, specialHours, b.day);
    const m = Number(b.pickup.slice(0, 2)) * 60 + Number(b.pickup.slice(3, 5));
    if (r && !r.some(([a, z]) => (m >= a && m <= z) || (m + 1440 >= a && m + 1440 <= z))) return NextResponse.json({ error: r.length ? `Ce jour-là, nous sommes ouverts : ${rangesLabel(r)}. Choisissez une autre heure.` : "Nous sommes fermés ce jour-là. Choisissez un autre jour." }, { status: 409 });
  }
  // Jury-500 n°209 : fermé (congés) = pas de commande ce jour-là.
  const orderDay = b.day || slot || today;
  if (closedOn(site.content, orderDay)) return NextResponse.json({ error: `${site.content.notice!.text} : pas de commande ce jour-là. Merci et à bientôt !` }, { status: 409 });
  const kind = compose ? KINDS[compose.kind] : null;
  if (fromCompose && kind?.date) {
    const first = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
    if (!b.day || b.day < first) return NextResponse.json({ error: "Choisissez un jour à partir d'aujourd'hui." }, { status: 400 });
  }
  if (b.delivery && (!shop?.delivery || b.address.length < 8)) return NextResponse.json({ error: "Indiquez l'adresse de livraison complète." }, { status: 400 });

  const lines: { name: string; qty: number; price: number }[] = [];
  for (const { key, qty } of b.items) {
    const [a, n] = key.split("-");
    const it = a === "p" ? shop?.products[Number(n)] : site.content.offer.categories[Number(a)]?.items[Number(n)];
    const price = it ? priceCents(it.price) : null;
    if (!it || !price) return NextResponse.json({ error: "La carte a changé : rechargez la page." }, { status: 409 });
    lines.push({ name: it.name, qty, price });
  }
  if (pizza) {
    const base = priceCents(pizza.price);
    const tops = new Map(pizza.toppings.map((t) => [t.id, priceCents(t.price) ?? 0]));
    for (const p of b.pizzas) {
      const toppings = [...new Set(p.toppings)];
      if (!base || !pizza.bases.includes(p.base) || toppings.length > pizza.max || toppings.some((t) => !tops.has(t)))
        return NextResponse.json({ error: "Les ingrédients ont changé : rechargez la page." }, { status: 409 });
      const price = base + toppings.reduce((n, t) => n + (tops.get(t) ?? 0), 0);
      const desc = [BASE_INFO[p.base].label.toLowerCase(), ...toppings.map((t) => TOPPING_INFO[t].label.toLowerCase())].join(", ");
      lines.push({ name: `Pizza composée : ${desc}`.slice(0, 200), qty: p.qty, price });
    }
  }
  if (compose && kind) {
    const base = priceCents(compose.price);
    const offered = new Map(compose.items.map((t) => [t.id, { price: priceCents(t.price) ?? 0, label: t.label }]));
    const noun = variantOf(compose).noun;
    for (const c of b.composes) {
      const picks = [...new Set(c.picks)];
      const bad = !base || picks.some((id) => !offered.has(id) || !itemOf(compose.kind, id))
        || kind.steps.some((st) => { const n = picks.filter((id) => itemOf(compose.kind, id)?.step === st.id).length; return n > st.max || (n < st.min && compose.items.some((t) => itemOf(compose.kind, t.id)?.step === st.id)); });
      if (bad) return NextResponse.json({ error: "Les choix ont changé : rechargez la page." }, { status: 409 });
      const price = base + picks.reduce((n, id) => n + offered.get(id)!.price, 0);
      const desc = picks.map((id) => offered.get(id)!.label.toLowerCase()).join(", ");
      const msg = kind.message && c.message ? ` · « ${c.message} »` : "";
      lines.push({ name: `${noun[0].toUpperCase()}${noun.slice(1)} composé${/^(salade|coupe|assiette)$/.test(compose.variant) ? "e" : ""} : ${desc}${msg}`.slice(0, 200), qty: kind.booking ? 1 : c.qty, price });
    }
  }
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const laterDay = slot && slot !== today ? new Date(`${slot}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : "";
  const dayText = laterDay ? `📅 Pour le ${laterDay}` : fromCompose && b.day ? `📅 ${kind?.booking ? "Rendez-vous souhaité le" : "Pour le"} ${new Date(`${b.day}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}${kind?.booking ? ` à ${b.pickup}` : ""}` : "";

  const supabase = await createClient();
  const { data: orderId, error } = await supabase.rpc("place_order", {
    p_slug: b.slug, p_name: b.name, p_phone: b.phone, p_pickup: b.pickup, p_items: lines, p_total: total,
    p_note: (b.delivery ? `🚚 Livraison : ${b.address}${b.note ? ` · ${b.note}` : ""}` : [dayText, b.note].filter(Boolean).join(" · ")).slice(0, 300),
  });
  if (error || typeof orderId !== "string") {
    if (error?.message?.includes("commande_trop")) return NextResponse.json({ error: "Beaucoup de commandes aujourd'hui : merci d'appeler directement." }, { status: 429 });
    console.error("Commande impossible", error);
    return NextResponse.json({ error: "La commande en ligne n'est pas disponible pour le moment. Merci d'appeler." }, { status: 503 });
  }

  after(() => notifyOwner(b.slug, {
    title: b.delivery ? "Nouvelle commande à livrer" : fromPizza ? "Nouvelle pizza à préparer 🍕" : fromCompose ? (kind?.booking ? "Nouvelle demande de rendez-vous ✂️" : `Nouvelle commande sur mesure ${kind?.emoji ?? ""}`.trim()) : "Nouvelle commande",
    body: `${b.name}${dayText ? ` · ${dayText.replace("📅 ", "")}` : ""} · ${lines.map((l) => `${l.qty} ${l.name}`).join(", ").slice(0, 120)} · ${(total / 100).toFixed(2).replace(".", ",")} €`,
    url: "/tableau-de-bord/commandes", tag: "commande",
  }));

  // Paiement en ligne si le restaurant l'a activé et que son compte Stripe est prêt.
  const pay = fromShop ? { online: true, account: shop?.account } : kind?.booking && fromCompose ? null : custom && !site.content.order?.enabled ? null : site.content.order;
  const acct = pay?.online ? await shopAccount(pay.account, site.ownerId).catch(() => null) : null;
  // Jury 29/12 n°5 : récapitulatif par e-mail (paiement en ligne : c'est Stripe qui envoie le reçu).
  const wantsMail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email) && (await allow(`commande-mail:${visitorKey(request)}`, 5, HOUR));
  const recap = async () => {
    const c = site.content;
    const day = b.day ? new Date(`${b.day}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) : laterDay || "aujourd'hui";
    const booking = Boolean(fromCompose && kind?.booking);
    await sendEmail({
      to: b.email, fromName: c.brand.name, replyTo: await ownerReplyTo(b.slug, c.contact.email),
      subject: `Votre ${booking ? "demande" : "commande"} chez ${c.brand.name}`, kicker: c.brand.name, title: booking ? "Votre demande est bien envoyée" : "Votre commande est bien envoyée",
      lines: [
        ...lines.map((l) => `${l.qty} × ${l.name.replace(/ · «.*»$/, "")} · ${((l.qty * l.price) / 100).toFixed(2).replace(".", ",")} €`),
        `Total : ${(total / 100).toFixed(2).replace(".", ",")} €, à payer ${b.delivery ? "à la livraison" : "sur place"}.`,
        `${b.delivery ? "Livraison souhaitée" : booking ? "Rendez-vous souhaité" : "À retirer"} : ${day} à ${b.pickup.replace(":", "h")}.`,
        ...(c.contact.address && !b.delivery ? [`Adresse : ${c.contact.address}`] : []),
        ...(c.contact.phone ? [`Un changement ? Appelez le ${c.contact.phone}.`] : []),
      ],
      footer: `Vous recevez cet e-mail car vous avez commandé sur le site de ${c.brand.name}.`,
    });
  };
  if (!acct) {
    if (wantsMail) after(recap);
    return NextResponse.json({ ok: true, ...(laterDay ? { when: `${laterDay} à ${b.pickup.replace(":", "h")}` } : {}) });
  }
  try {
    const back = `${new URL(request.url).origin}/s/${b.slug}`;
    const hash = fromPizza ? "#composer" : fromCompose ? "#compose" : fromShop ? "#boutique" : "#commander";
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      line_items: lines.map((l) => ({ quantity: l.qty, price_data: { currency: "eur", unit_amount: l.price, product_data: { name: l.name } } })),
      ...(laterDay ? { custom_text: { submit: { message: `Retrait le ${laterDay} à ${b.pickup.replace(":", "h")}` } } } : {}),
      payment_intent_data: { ...(wantsMail ? { receipt_email: b.email } : {}), application_fee_amount: Math.round(total * BOOKING_FEE), description: `Commande à emporter · ${b.name} · ${b.pickup}` },
      metadata: { order: orderId, slug: b.slug },
      success_url: `${back}?commande=ok${hash}`,
      cancel_url: `${back}?commande=annule${hash}`,
    }, { stripeAccount: acct.id });
    await supabase.rpc("attach_order_payment", { p_order: orderId, p_session: session.id });
    return NextResponse.json({ ok: true, payUrl: session.url });
  } catch (err) {
    console.error("Paiement commande", err);
    return NextResponse.json({ ok: true });
  }
}
