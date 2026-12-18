import { NextResponse } from "next/server";
import { billingEnabled, getOrCreateCustomer, safeReturn, stripe } from "@/lib/billing/stripe";
import { isTeam, videoCredits } from "@/lib/site/limits";
import { VIDEO_PACKS } from "@/lib/pricing";
import { createClient } from "@/lib/supabase/server";

/* Packs de vidéos IA du Mode cinéma (09/12), comme les packs de modifications :
   les achats sont relus chez Stripe (metadata.kind = "pack_videos"), rien à stocker chez nous. */

/** Crédits de vidéos restants (left = null : sans limite, équipe SiteClic). */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  const c = await videoCredits(supabase, user).catch(() => undefined);
  return NextResponse.json({
    left: c === null ? null : c?.left ?? 0,
    total: c === null ? null : c?.total ?? 0,
    payment: billingEnabled(),
    team: isTeam(user),
  });
}

/** Achat d'un pack de crédits vidéo (paiement unique, ne périme pas). */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!billingEnabled()) return NextResponse.json({ error: "Le paiement en ligne ouvre bientôt. En attendant, écrivez-nous si vous voulez des vidéos." }, { status: 409 });
  const body = await request.json().catch(() => ({}));
  const pack = VIDEO_PACKS.find((p) => p.id === body?.pack);
  if (!pack) return NextResponse.json({ error: "Choisissez un pack." }, { status: 400 });
  const retour = safeReturn(typeof body?.retour === "string" ? body.retour : undefined, "/tableau-de-bord");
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
          unit_amount: pack.cents,
          product_data: { name: `SiteClic · Vidéos IA · ${pack.name} (${pack.credits} crédits)`, description: `${pack.note}. Paiement unique, les crédits ne périment pas.` },
        },
      }],
      metadata: { kind: "pack_videos", pack: pack.id, user_id: user.id },
      success_url: `${origin}${retour}`,
      cancel_url: `${origin}${retour}`,
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Achat pack vidéos", err);
    return NextResponse.json({ error: "Impossible d'ouvrir le paiement. Réessayez." }, { status: 502 });
  }
}
