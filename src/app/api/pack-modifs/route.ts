import { NextResponse } from "next/server";
import { billingEnabled, getOrCreateCustomer, getSubscription, safeReturn, stripe } from "@/lib/billing/stripe";
import { isTeam } from "@/lib/team";
import { editsLeft } from "@/lib/site/limits";
import { EDIT_PACKS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

/** Combien de modifications par l'IA il reste au compte (pour la section « Packs IA » de l'éditeur). */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const [left, sub] = await Promise.all([editsLeft(supabase, user).catch(() => null), getSubscription(user).catch(() => null)]);
  // Formule actuelle : seulement pour un vrai abonnement payé (pas l'équipe ni la période « gratuit pour le moment »).
  const real = billingEnabled() && !isTeam(user) && sub?.active;
  return NextResponse.json({ ...(left ?? {}), payment: billingEnabled(), plan: real ? sub?.plan ?? "essentiel" : null, team: isTeam(user) });
}

/** Achat d'un pack de modifications par l'IA (paiement unique, ne périme pas). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!billingEnabled()) return NextResponse.json({ error: "Le paiement en ligne ouvre bientôt. En attendant, écrivez-nous si vous avez besoin de modifications en plus." }, { status: 409 });
  const body = await request.json().catch(() => ({}));
  const pack = EDIT_PACKS.find((p) => p.id === body?.pack);
  if (!pack) return NextResponse.json({ error: "Choisissez un pack." }, { status: 400 });
  // Le plus grand pack se prend en plusieurs tranches, au même prix par tranche (proportionnel).
  const biggest = EDIT_PACKS[EDIT_PACKS.length - 1];
  const qty = pack.id === biggest.id ? Math.min(1000, Math.max(1, Math.floor(Number(body?.qty) || 1))) : 1;
  const retour = safeReturn(typeof body?.retour === "string" ? body.retour : undefined, "/tableau-de-bord");
  const origin = new URL(request.url).origin;
  try {
    const customer = await getOrCreateCustomer(supabase, user);
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      customer,
      locale: "fr",
      line_items: [{
        quantity: qty,
        price_data: {
          currency: "eur",
          unit_amount: pack.cents,
          product_data: { name: `SiteClic · ${pack.edits} modifications par l'IA`, description: "Paiement unique. Les modifications ne périment pas." },
        },
      }],
      metadata: { kind: "pack_modifs", pack: pack.id, qty: String(qty), user_id: user.id },
      success_url: `${origin}${retour}`,
      cancel_url: `${origin}${retour}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Achat pack de modifications", err);
    return NextResponse.json({ error: "Impossible d'ouvrir le paiement. Réessayez." }, { status: 502 });
  }
}
