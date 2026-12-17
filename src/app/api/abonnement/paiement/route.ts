import { NextResponse } from "next/server";
import { z } from "zod";
import { billingEnabled, getOrCreateCustomer, safeReturn, stripe } from "@/lib/billing/stripe";
import { LEGAL } from "@/lib/legal";
import { HOSTING, OFFERS, PLANS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

const Body = z.object({
  retour: z.string().max(300).optional(),
  offer: z.enum(["site", "pack5"]).default("site"),
  hosting: z.enum(["an", "mois", "moi"]).default("an"),
  plan: z.enum(["essentiel", "pro", "premium"]).default("essentiel"),
  cgv: z.boolean().default(false),
});

/** Ouvre la page de paiement sécurisée Stripe : le site (paiement unique) + la formule (à l'année ou au mois). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!billingEnabled()) return NextResponse.json({ error: "Le paiement n'est pas encore ouvert." }, { status: 503 });

  const parsed = Body.safeParse(await request.json().catch(() => ({})));
  const b = parsed.success ? parsed.data : Body.parse({});
  // Les conditions générales de vente doivent être acceptées avant de payer (case à cocher).
  if (!b.cgv) return NextResponse.json({ error: "Cochez la case pour accepter les conditions générales de vente." }, { status: 400 });
  const retour = safeReturn(b.retour);
  const origin = new URL(request.url).origin;
  const offer = OFFERS.find((o) => o.id === b.offer) ?? OFFERS[0];
  const self = b.hosting === "moi"; // le client héberge lui-même son site (compte Netlify à son nom)
  const yearly = b.hosting !== "mois";
  const plan = PLANS.find((p) => p.id === b.plan) ?? PLANS[0];
  if (self && plan.id !== "essentiel") return NextResponse.json({ error: "L'hébergement chez vous existe seulement avec l'Hébergement simple (pas avec Pro ou Premium)." }, { status: 400 });

  try {
    const customer = await getOrCreateCustomer(supabase, user);
    const session = await stripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: user.id,
      locale: "fr",
      allow_promotion_codes: true,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: offer.cents,
            product_data: { name: `SiteClic · ${offer.name}`, description: [`${offer.edits} modifications par l'IA comprises`, ...offer.features].join(" · ") },
          },
        },
        {
          // Une formule (hébergement) par site : le pack 5 sites paie 5 formules.
          quantity: offer.sites,
          price_data: {
            currency: "eur",
            unit_amount: self ? HOSTING.selfCents : yearly ? plan.yearCents : plan.monthCents,
            recurring: { interval: yearly ? "year" : "month" },
            product_data: self
              ? { name: "Services SiteClic (site hébergé chez vous)", description: "Mises à jour de votre site sur votre compte Netlify, réservation, assistant, avis et agenda. Sans engagement." }
              : { name: plan.id === "essentiel" ? "SiteClic · Hébergement" : `SiteClic · Formule ${plan.name} (hébergement compris)`, description: `${plan.features.join(" · ")}. Sans engagement.` },
          },
        },
      ],
      custom_text: { submit: { message: `En payant, vous acceptez les conditions générales de vente de SiteClic (version du ${LEGAL.cgvVersion}) : ${origin}/cgv` } },
      metadata: { user_id: user.id, cgv_acceptees: LEGAL.cgvVersion },
      subscription_data: { metadata: { user_id: user.id, offer: offer.id, hosting: b.hosting, plan: plan.id, cgv_acceptees: LEGAL.cgvVersion, cgv_acceptees_le: new Date().toISOString() } },
      success_url: `${origin}/abonnement/merci?retour=${encodeURIComponent(retour)}`,
      cancel_url: `${origin}/abonnement?retour=${encodeURIComponent(retour)}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Paiement Stripe impossible", err);
    return NextResponse.json({ error: "Le paiement n'a pas pu s'ouvrir. Réessayez dans un instant." }, { status: 500 });
  }
}
