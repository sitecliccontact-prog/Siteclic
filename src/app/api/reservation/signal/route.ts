import { NextResponse } from "next/server";
import { settle } from "@/lib/site/paid-booking";

/* Signal de Stripe : un client a payé (ou laissé passer le délai). Le message n'est qu'un « va voir » :
   on n'en lit que le numéro de la réservation, et l'état réel est relu chez Stripe avec notre clé. */
export async function POST(request: Request) {
  const event = await request.json().catch(() => null);
  const id = event?.data?.object?.metadata?.resa;
  if (typeof id !== "string") return NextResponse.json({ ok: true });
  try {
    await settle(id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Signal de paiement", e);
    return NextResponse.json({ ok: false }, { status: 500 }); // Stripe réessaiera
  }
}
