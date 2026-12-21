import { after, NextResponse } from "next/server";
import { notifyOwner, whenLabel } from "@/lib/push";
import { resaAct, resaLinkValid, type ResaAction } from "@/lib/resa-links";
import { mailCustomer } from "@/lib/resa-mail";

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
  if (a === "annulee") {
    after(() => notifyOwner(r.slug, {
      title: r.kind === "rdv" ? "Rendez-vous annulé" : "Réservation annulée",
      body: `${r.name} a annulé${r.kind === "rdv" ? ` son rendez-vous${r.service ? ` (${r.service})` : ""}` : ` sa table pour ${r.people}`}, ${when}. La place est libre.`,
      url: "/tableau-de-bord/reservations", tag: "annulation",
    }));
  } else {
    after(() => mailCustomer({ ...r, siteName: r.site }, a === "confirmee").then(() => null, () => null));
  }
  return back("ok");
}
