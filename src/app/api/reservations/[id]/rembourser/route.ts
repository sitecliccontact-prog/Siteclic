import { NextResponse } from "next/server";
import { billingEnabled } from "@/lib/billing/stripe";
import { refundBooking } from "@/lib/site/paid-booking";
import { createClient } from "@/lib/supabase/server";

/* Le commerçant rend l'argent d'une réservation annulée (geste commercial, ou remboursement automatique raté). */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Veuillez vous reconnecter." }, { status: 401 });
  if (!billingEnabled()) return NextResponse.json({ error: "Le paiement en ligne n'est pas encore activé." }, { status: 503 });
  // Protégé par la base : un commerçant ne voit que les réservations de ses propres sites.
  const { data: r } = await supabase.from("reservations").select("id").eq("id", id).maybeSingle();
  if (!r) return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
  try {
    const refunded = await refundBooking(id);
    return refunded ? NextResponse.json({ ok: true, refunded }) : NextResponse.json({ error: "Rien à rembourser : c'est déjà fait." }, { status: 409 });
  } catch {
    return NextResponse.json({ error: "Le remboursement n'est pas passé. Réessayez, ou faites-le depuis votre compte Stripe." }, { status: 502 });
  }
}
