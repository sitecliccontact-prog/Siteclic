import { NextResponse } from "next/server";
import { settle } from "@/lib/site/paid-booking";

/* Retour de la page de paiement Stripe : on vérifie le paiement, puis on ramène le client sur le site du commerce. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const { state, row } = await settle(url.searchParams.get("r") ?? "", url.searchParams.get("retour") === "annule")
    .catch((e) => { console.error("Retour de paiement", e); return { state: "attente" as const, row: null }; });
  return NextResponse.redirect(new URL(row ? `/s/${row.slug}?paiement=${state}#reserver` : "/", url.origin), 303);
}
