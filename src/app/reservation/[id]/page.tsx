import type { Metadata } from "next";
import { whenLabel } from "@/lib/push";
import { resaAct, resaLinkValid, type ResaAction } from "@/lib/resa-links";

export const metadata: Metadata = { title: "Ma réservation", robots: { index: false } };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> };

const TEXT: Record<ResaAction, { ask: string; button: string; done: string }> = {
  annulee: { ask: "Annuler ?", button: "Oui, annuler", done: "C'est annulé. Le commerce est prévenu et la place est libérée. Merci d'avoir prévenu !" },
  confirmee: { ask: "Confirmer cette demande ?", button: "✓ Confirmer", done: "C'est confirmé. Le client reçoit un e-mail de confirmation s'il a laissé son adresse." },
  refusee: { ask: "Refuser cette demande ?", button: "Refuser", done: "C'est refusé. Le client est prévenu par e-mail s'il a laissé son adresse." },
};

/* Page ouverte depuis un bouton d'e-mail (jury-500 n°123 et 308) : on montre la demande et on demande de confirmer. */
export default async function ResaLink({ params, searchParams }: Props) {
  const { id } = await params;
  const q = await searchParams;
  const a = (q.a ?? "") as ResaAction;
  const ok = Boolean(TEXT[a]) && resaLinkValid(id, a, q.t ?? "");
  const r = ok ? await resaAct(id, "voir") : null;
  const t = TEXT[a];
  const rdv = r?.kind === "rdv";
  const what = r ? (rdv ? `Rendez-vous${r.service ? ` (${r.service})` : ""}` : `Table pour ${r.people} personne${r.people > 1 ? "s" : ""}`) : "";
  const brand = r?.content?.brand?.name || r?.site || "";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold tracking-tight">{brand || <>Site<span className="text-clic">Clic</span></>}</p>
      {!ok || !r ? (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Ce lien ne marche pas.</h1>
          <p className="mt-3 text-muted">Utilisez le lien du dernier e-mail reçu, ou appelez directement le commerce.</p>
        </>
      ) : q.fait ? (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            {q.fait === "ok" ? "C'est fait." : q.fait === "deja" ? "C'était déjà fait." : q.fait === "trop-tard" ? "Ce n'est plus possible." : "Désolé, ça n'a pas marché."}
          </h1>
          <p className="mt-3 text-muted">
            {q.fait === "ok" ? t.done
              : q.fait === "deja" ? "Rien d'autre à faire."
              : q.fait === "trop-tard" ? (a === "annulee" ? "Cette réservation est déjà passée ou annulée. Pour toute question, appelez le commerce." : "Cette demande a déjà été traitée dans le tableau des réservations.")
              : "Réessayez dans quelques minutes, ou appelez directement le commerce."}
          </p>
        </>
      ) : (
        <form method="post" action="/api/reservation-lien">
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">{a === "annulee" ? `Annuler votre ${rdv ? "rendez-vous" : "réservation"} ?` : t.ask}</h1>
          <p className="mt-4 rounded-2xl border border-line bg-card px-4 py-3 text-ink">
            <b>{r.name}</b><br />{what}<br />{whenLabel(r.day, r.time)}{brand ? ` · ${brand}` : ""}
          </p>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="a" value={a} />
          <input type="hidden" name="t" value={q.t} />
          <button type="submit" className={`mt-6 w-full rounded-full px-6 py-4 font-semibold text-white ${a === "confirmee" ? "bg-clic" : a === "annulee" ? "bg-red-500/90" : "bg-white/10"}`}>{t.button}</button>
        </form>
      )}
    </main>
  );
}
