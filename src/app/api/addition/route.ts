import { NextResponse } from "next/server";
import { z } from "zod";
import { shopAccount } from "@/lib/billing/shop";
import { stripe } from "@/lib/billing/stripe";
import { TABLE_FEE, TIP_FEE } from "@/lib/pricing";
import { getPublishedSite } from "@/lib/site/published";

/* Payer l'addition en scannant le code de la table, avec pourboire facultatif.
   Paiement sur le compte Stripe du commerçant ; SiteClic garde 1 % de l'addition et 3 % du pourboire. */

const Body = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  amount: z.number().int().min(0).max(500000),
  tip: z.number().int().min(0).max(50000),
  table: z.string().trim().max(20).default(""),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Vérifiez le montant." }, { status: 400 });
  const b = parsed.data;
  const site = await getPublishedSite(b.slug);
  const c = site?.content;
  const bill = c?.payTable?.enabled ? b.amount : 0;
  const tip = c?.tips?.enabled ? b.tip : 0;
  if (!site?.available || !c || bill + tip < 100) {
    return NextResponse.json({ error: bill + tip > 0 ? "Le montant minimum est de 1 €." : "Le paiement en ligne n'est pas proposé ici." }, { status: 400 });
  }
  const acct = await shopAccount(c.payAccount, site.ownerId).catch(() => null);
  if (!acct) return NextResponse.json({ error: "Le paiement en ligne n'est pas encore activé. Merci de régler sur place." }, { status: 503 });

  const name = c.brand.name;
  const line = (label: string, cents: number) => ({ quantity: 1, price_data: { currency: "eur", unit_amount: cents, product_data: { name: label } } });
  const items = [
    ...(bill > 0 ? [line(`Addition · ${name}${b.table ? ` · table ${b.table}` : ""}`, bill)] : []),
    ...(tip > 0 ? [line(`Pourboire pour l'équipe · ${name}`, tip)] : []),
  ];
  try {
    const back = `${new URL(request.url).origin}/s/${b.slug}/payer`;
    const t = b.table ? `table=${encodeURIComponent(b.table)}` : "";
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      locale: "fr",
      line_items: items,
      payment_intent_data: {
        application_fee_amount: Math.round(bill * TABLE_FEE + tip * TIP_FEE),
        description: [bill ? `Addition${b.table ? ` table ${b.table}` : ""}` : "", tip ? "pourboire" : ""].filter(Boolean).join(" + "),
      },
      metadata: { slug: b.slug, table: b.table, bill: String(bill), tip: String(tip) },
      success_url: `${back}?merci=1${t ? `&${t}` : ""}`,
      cancel_url: `${back}${t ? `?${t}` : ""}`,
    }, { stripeAccount: acct.id });
    return NextResponse.json({ payUrl: session.url });
  } catch (err) {
    console.error("Paiement addition", err);
    return NextResponse.json({ error: "Le paiement n'a pas pu s'ouvrir. Réessayez." }, { status: 502 });
  }
}
