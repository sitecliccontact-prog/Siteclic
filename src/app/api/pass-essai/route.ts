import { NextResponse } from "next/server";
import { getOrCreateCustomer, safeReturn, stripe } from "@/lib/billing/stripe";
import { trialPassMode } from "@/lib/billing/trial-pass";
import { TRIAL_PASS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

/** Achat du pass essai : 1 € = 1 site créé par l'IA + 3 modifications par l'IA (paiement unique). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!trialPassMode()) return NextResponse.json({ error: "L'essai est gratuit pour le moment : rien à payer." }, { status: 409 });
  const body = await request.json().catch(() => ({}));
  const retour = safeReturn(typeof body?.retour === "string" ? body.retour : undefined, "/tableau-de-bord/creer");
  const origin = new URL(request.url).origin;
  try {
    const customer = await getOrCreateCustomer(supabase, user);
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer,
      locale: "fr",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: TRIAL_PASS.cents,
          product_data: { name: `Essai SiteClic · ${TRIAL_PASS.sites} site + ${TRIAL_PASS.edits} modifications par l'IA` },
        },
      }],
      metadata: { kind: "pass_essai", user_id: user.id },
      success_url: `${origin}${retour}`,
      cancel_url: `${origin}${retour}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Achat pass essai", err);
    return NextResponse.json({ error: "Impossible d'ouvrir le paiement. Réessayez." }, { status: 502 });
  }
}
