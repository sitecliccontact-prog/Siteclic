import { after, NextResponse } from "next/server";
import { notifyOwner, whenLabel } from "@/lib/push";
import { resaAct, resaLinkValid, type ResaAction } from "@/lib/resa-links";
import { mailCustomer } from "@/lib/resa-mail";
import { payRow, refundBooking } from "@/lib/site/paid-booking";
import { euros, refundable } from "@/lib/site/pay-rule";

/* Boutons des e-mails (jury-500 n°123 et 308) : le client annule, le commerçant confirme ou refuse.
   Seulement en POST (le bouton de la page), jamais à la simple ouverture du lien :
   les messageries ouvrent parfois les liens toutes seules pour les vérifier. */

export async function POST(request: Request) {
  const f = await request.formData().catch(() => null);
  const id = String(f?.get("id") ?? "");
  const a = String(f?.get("a") ?? "") as ResaAction;
  const t = String(f?.get("t") ?? "");
  const back = (fait: string) => NextResponse.redirect(new URL(`/reservation/${encodeURIComponent(id)}?a=${a}&t=${encodeURIComponent(t)}&fait=${fait}`, request.url), 303);
  if (!["annulee", "confirmee", "refusee"].includes(a) || !resaLinkValid(id, a, t)) return back("lien");
  const r = await resaAct(id, a);
  if (!r) return back("erreur");
  if (r.already) return back(r.status === a ? "deja" : "trop-tard");
  const when = whenLabel(r.day, r.time);
  // Payée d'avance : rendue si le client annule à temps, et toujours rendue si c'est le commerce qui refuse.
  const paid = await payRow(id).catch(() => null);
  const prepaid = paid?.pay_mode === "acompte" && paid.pay_amount > 0;
  const giveBack = prepaid && (a === "refusee" || (a === "annulee" && refundable(paid.day, paid.time, paid.pay_refund_hours)));
  const refunded = giveBack ? await refundBooking(id).catch(() => -1) : 0;
  if (refunded < 0) after(() => notifyOwner(r.slug, {
    title: "Remboursement à faire", body: `${r.name}, ${when} : le remboursement automatique n'est pas passé. Touchez « Rembourser » dans vos réservations.`,
    url: "/tableau-de-bord/reservations", tag: "remboursement",
  }));
  if (a === "annulee") {
    const money = !prepaid ? "" : refunded > 0 ? ` ${euros(refunded)} rendus au client.` : refunded === 0 ? ` Annulée trop tard : vous gardez les ${euros(paid.pay_amount)}.` : "";
    after(() => notifyOwner(r.slug, {
      title: r.kind === "rdv" ? "Rendez-vous annulé" : "Réservation annulée",
      body: `${r.name} a annulé${r.kind === "rdv" ? ` son rendez-vous${r.service ? ` (${r.service})` : ""}` : ` sa table pour ${r.people}`}, ${when}. La place est libre.${money}`,
      url: "/tableau-de-bord/reservations", tag: "annulation",
    }));
  } else {
    after(() => mailCustomer({ ...paid, ...r, pay_refunded: Math.max(0, refunded), siteName: r.site }, a === "confirmee").then(() => null, () => null));
  }
  return back(refunded < 0 ? "ok-attente" : prepaid && a === "annulee" ? (refunded ? "ok-rendu" : "ok-garde") : "ok");
}
