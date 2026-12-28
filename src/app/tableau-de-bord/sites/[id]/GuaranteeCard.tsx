"use client";

import { useEffect, useRef, useState } from "react";
import { NO_REFUND, REFUND_HOURS } from "@/lib/site/pay-rule";
import type { SiteContent } from "@/lib/site/schema";

type State = { enabled: boolean; connected: boolean; ready: boolean };
type Mode = "aucun" | "empreinte" | "acompte";

/** Faire payer la réservation : payée d'avance, ou carte seulement enregistrée. L'argent va sur le compte Stripe du restaurant.
    Marche avec le simple formulaire : pas besoin de plan de salle. */
export function GuaranteeCard({ id, content, busy, onSave }: {
  id: string; content: SiteContent; busy: boolean;
  onSave: (pay: { mode: Mode; perPerson: number; refundHours: number }) => Promise<void>;
}) {
  const pay = content.booking?.pay;
  const [mode, setMode] = useState<Mode>(pay?.mode ?? "aucun");
  const [amount, setAmount] = useState(pay?.perPerson || 10);
  const saved = pay?.refundHours ?? REFUND_HOURS;
  const [refund, setRefund] = useState(saved !== NO_REFUND);
  const [hours, setHours] = useState(saved === NO_REFUND ? REFUND_HOURS : saved);
  const refundHours = refund ? hours : NO_REFUND;
  const [state, setState] = useState<State | null>(null);
  const [opening, setOpening] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/paiements").then((r) => r.json()).then(setState).catch(() => setState(null));
  }, []);

  // Réglage choisi avant de relier la banque : dès que le compte existe, il s'applique tout seul.
  const linked = useRef(false);
  useEffect(() => {
    if (linked.current || busy || !state?.connected || !pay || pay.mode === "aucun" || pay.account) return;
    linked.current = true;
    void onSave({ mode: pay.mode, perPerson: pay.perPerson, refundHours: saved });
  });

  async function connect() {
    setOpening(true);
    setErr("");
    const res = await fetch("/api/paiements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ retour: `/tableau-de-bord/sites/${id}` }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.url) { window.location.href = d.url; return; }
    setErr(d?.error || "Impossible d'ouvrir Stripe. Réessayez.");
    setOpening(false);
  }

  const dirty = mode !== (pay?.mode ?? "aucun") || (mode !== "aucun" && amount !== (pay?.perPerson ?? 0)) || (mode === "acompte" && refundHours !== saved);
  const live = mode !== "aucun" && Boolean(pay?.account) && pay?.mode === mode;

  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="font-medium">Faire payer la réservation</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Fini les fausses réservations et les tables vides : sans paiement, la réservation n&apos;existe pas. Marche avec le simple formulaire, avec ou sans plan de salle.
      </p>

      <div className="mt-3 flex gap-1 rounded-full border border-line p-1 text-xs">
        {([["aucun", "Non"], ["acompte", "Payer d'avance"], ["empreinte", "Carte gardée"]] as const).map(([m, label]) => (
          <button key={m} type="button" onClick={() => setMode(m)}
            className={`flex-auto whitespace-nowrap rounded-full px-2 py-2 ${mode === m ? "bg-clic text-onclic" : "text-muted"}`}>{label}</button>
        ))}
      </div>
      {mode !== "aucun" && (
        <>
          <p className="mt-2 text-xs text-muted">
            {mode === "empreinte"
              ? "Rien n'est débité : la carte est seulement enregistrée. Si le client ne vient pas, vous prélevez le montant en un bouton, depuis vos réservations."
              : "Le client paie tout de suite en réservant. Vous le déduisez de son addition. S'il ne vient pas, vous gardez l'argent."}
          </p>
          <label className="mt-3 flex items-center gap-3 text-sm">
            <span className="text-muted">Montant par personne</span>
            <input type="number" min={1} max={500} value={amount} onChange={(e) => setAmount(Math.max(0, Math.min(500, +e.target.value || 0)))}
              className="w-20 rounded-xl border border-line bg-cream px-3 py-2 text-right outline-none" />
            <span>€</span>
          </label>
          {mode === "acompte" && (
            <div className="mt-3 border-t border-line pt-3 text-sm">
              <label className="flex items-center gap-3">
                <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} className="h-5 w-5 accent-[var(--clic,#f97316)]" />
                <span>Rembourser le client s&apos;il annule à temps</span>
              </label>
              {refund && (
                <label className="mt-3 flex items-center gap-3">
                  <span className="text-muted">Au moins</span>
                  <input type="number" min={0} max={720} value={hours} onChange={(e) => setHours(Math.max(0, Math.min(720, Math.round(+e.target.value) || 0)))}
                    className="w-20 rounded-xl border border-line bg-cream px-3 py-2 text-right outline-none" />
                  <span className="text-muted">heures avant</span>
                </label>
              )}
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {refund ? "Après ce délai, vous gardez l'argent." : "Le client est prévenu avant de payer."} Si c&apos;est vous qui refusez ou annulez, il est toujours remboursé tout seul.
              </p>
            </div>
          )}
        </>
      )}

      {mode !== "aucun" && state && (
        <div className="mt-3 rounded-xl bg-clic/5 p-3 text-xs leading-relaxed">
          {!state.enabled ? (
            <p>Le paiement en ligne ouvre bientôt. Votre réglage est gardé. En attendant, les réservations arrivent normalement, sans paiement.</p>
          ) : state.ready ? (
            <p>✓ Votre compte Stripe est relié. L&apos;argent arrive directement sur votre compte bancaire.</p>
          ) : (
            <>
              <p>Pour recevoir l&apos;argent, reliez votre compte bancaire (5 minutes, chez Stripe, sécurisé).</p>
              <button type="button" onClick={connect} disabled={opening}
                className="mt-2 w-full rounded-full border border-clic py-2 font-medium text-clic disabled:opacity-50">
                {opening ? "Ouverture…" : state.connected ? "Terminer mon inscription Stripe" : "Relier mon compte bancaire"}
              </button>
            </>
          )}
          <p className="mt-2 text-muted">Frais de service SiteClic : 2 % des montants encaissés.</p>
        </div>
      )}
      {err && <p className="mt-2 text-xs text-red-400">{err}</p>}

      <button type="button" disabled={busy || !dirty || (mode !== "aucun" && amount < 1)} onClick={() => onSave({ mode, perPerson: amount, refundHours })}
        className="mt-3 w-full rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40">
        Enregistrer
      </button>
      {live && <p className="mt-2 text-center text-xs text-muted">Actif sur votre site ✓</p>}
    </div>
  );
}
