"use client";

import { useEffect, useState } from "react";
import { QtyStepper } from "@/components/QtyStepper";
import { AI_FREE, AI_PLANS } from "@/lib/pricing";

const BIG = AI_PLANS[AI_PLANS.length - 1];

type Offer = { ready: boolean; plan: string | null; quota: number; used: number };

/** Option payante « Assistant IA de réservation » : packs de conversations rechargeables (tarif dégressif). */
export function AiOfferCard({ id, quiet = false }: { id: string; quiet?: boolean }) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [asked, setAsked] = useState("");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    fetch(`/api/sites/${id}/offre-ia`).then((r) => r.json()).then(setOffer).catch(() => setOffer(null));
  }, [id]);

  const team = offer && offer.quota >= 100000;
  const left = offer ? Math.max(0, offer.quota - offer.used) : 0;
  const bought = offer ? offer.quota > AI_FREE : false;
  const pct = offer && offer.quota > 0 && !team ? Math.min(100, Math.round((offer.used / offer.quota) * 100)) : 0;

  return (
    <div className="rounded-2xl border border-clic/40 bg-card p-4">
      <p className="text-[11px] font-medium uppercase tracking-[.2em] text-clic">Option</p>
      <p className="mt-1 font-medium">Assistant IA de réservation</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Vos clients réservent en parlant à un assistant qui connaît votre carte, vos horaires et vos tables, même la nuit.
        Vous payez seulement les conversations, par pack. Plus le pack est grand, moins la conversation coûte cher.
      </p>

      {team ? (
        <p className="mt-2 text-sm text-muted">Compte SiteClic : illimité (tests).</p>
      ) : offer && offer.ready ? (
        <>
          <p className="mt-3 text-sm">
            <span className="font-display text-2xl font-semibold tracking-tight">{left.toLocaleString("fr-FR")}</span>
            <span className="text-muted"> conversation{left > 1 ? "s" : ""} restante{left > 1 ? "s" : ""}</span>
          </p>
          {!bought && <p className="mt-1 text-xs text-muted">Les {AI_FREE} premières sont offertes pour essayer.</p>}
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-clic transition-all" style={{ width: `${pct}%` }} />
          </div>
          {left === 0 && (
            <p className="mt-2 text-xs text-amber-200">Plus de conversations : vos clients réservent avec le formulaire. Reprenez un pack pour rallumer l&apos;assistant.</p>
          )}
          {left > 0 && left <= Math.max(5, offer.quota * 0.1) && (
            <p className="mt-2 text-xs text-amber-200">Bientôt épuisé : rechargez maintenant pour que l&apos;assistant ne s&apos;arrête pas.</p>
          )}
        </>
      ) : null}

      {!team && (
        <div className="mt-3 grid gap-2">
          {AI_PLANS.map((p) => (
            <button key={p.id} type="button"
              onClick={() => setAsked(p.id)}
              className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${asked === p.id ? "border-clic bg-clic/10" : p.highlight ? "border-clic/50" : "border-line hover:border-ink/40"}`}>
              <span>
                <span className="block text-sm font-medium">{p.name}{p.highlight ? <span className="ml-2 rounded-full bg-clic px-2 py-0.5 text-[10px] text-onclic">Conseillé</span> : null}</span>
                <span className="mt-0.5 block text-[11px] text-muted">{p.note}</span>
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight">{p.price}</span>
            </button>
          ))}
          {asked === BIG.id && <QtyStepper qty={qty} setQty={setQty} unit={BIG.quota} cents={BIG.cents} label="conversations" />}
          <p className="text-[11px] text-muted">Paiement une fois, sans abonnement. Les conversations ne périment pas.</p>
        </div>
      )}
      {asked && !quiet && (
        <p className="mt-3 rounded-lg bg-clic/10 px-3 py-2 text-xs leading-relaxed">
          Le paiement en ligne ouvre bientôt. En attendant, écrivez-nous et nous ajoutons le pack pour vous.
        </p>
      )}
      {offer && !offer.ready && (
        <p className="mt-2 text-xs text-muted">Option en cours d&apos;installation.</p>
      )}
    </div>
  );
}
