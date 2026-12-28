"use client";

import Link from "next/link";
import { useState } from "react";
import { HOSTING, monthsFree, OFFERS, PLANS, TRIAL_PASS, type HostingChoice, type OfferId, type PlanId } from "@/lib/pricing";

function useRedirect(endpoint: string, body?: object) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true);
    setError("");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok && data?.url) {
      window.location.href = data.url;
      return;
    }
    setError(data?.error || "Une erreur est survenue. Réessayez dans un instant.");
    setBusy(false);
  }
  return { busy, error, go };
}

/** Choix de l'offre et de l'hébergement, puis paiement Stripe. */
export function PlanPicker({ retour }: { retour?: string }) {
  const [offer, setOffer] = useState<OfferId>("site");
  const [hosting, setHosting] = useState<HostingChoice>("an");
  const [plan, setPlanRaw] = useState<PlanId>("pro");
  const chosen = PLANS.find((p) => p.id === plan) ?? PLANS[0];
  // « Je l'héberge moi-même » n'existe qu'avec l'Hébergement simple (id "essentiel").
  const setPlan = (id: PlanId) => { setPlanRaw(id); if (id !== "essentiel" && hosting === "moi") setHosting("an"); };
  const [cgv, setCgv] = useState(false);
  const chosenOffer = OFFERS.find((o) => o.id === offer) ?? OFFERS[0];
  const total = chosenOffer.price;
  // Pack 5 sites : la formule est payée pour chacun des 5 sites.
  const times = chosenOffer.sites > 1 ? ` × ${chosenOffer.sites} sites` : "";
  const pill = (on: boolean) =>
    `flex-1 rounded-2xl border px-4 py-3 text-left transition ${on ? "border-clic bg-clic/10" : "border-line bg-card hover:border-ink/30"}`;
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">1. Votre site</legend>
        <div className="flex gap-2">
          {OFFERS.map((o) => (
            <button key={o.id} type="button" aria-pressed={offer === o.id} onClick={() => setOffer(o.id)} className={pill(offer === o.id)}>
              <span className="block text-sm font-medium">{o.name}</span>
              <span className="font-display text-xl font-semibold">{o.price}</span>
              <span className="block text-xs text-muted">{o.edits} modifications par l&apos;IA</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">2. Pour le garder en ligne : une seule formule</legend>
        <div className="flex gap-2">
          {PLANS.map((p) => (
            <button key={p.id} type="button" aria-pressed={plan === p.id} onClick={() => setPlan(p.id)} className={pill(plan === p.id)}>
              <span className="block text-sm font-medium">{p.name}</span>
              <span className="font-display text-xl font-semibold">{p.month}</span>
              <span className="block text-xs text-muted">par mois{times && " et par site"}</span>
              {p.included && <span className="mt-1 block text-[11px] font-medium text-clic">{p.included}</span>}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Paiement de la formule</legend>
        <div className="flex gap-2">
          <button type="button" aria-pressed={hosting === "an"} onClick={() => setHosting("an")} className={pill(hosting === "an")}>
            <span className="block text-sm font-medium">À l&apos;année</span>
            <span className="font-display text-xl font-semibold">{chosen.year}{times && <span className="text-sm font-normal text-muted">{times}</span>}</span>
            <span className="block text-xs text-muted">{monthsFree(chosen) ? `${monthsFree(chosen)} mois offerts` : "un seul paiement par an"}</span>
          </button>
          <button type="button" aria-pressed={hosting === "mois"} onClick={() => setHosting("mois")} className={pill(hosting === "mois")}>
            <span className="block text-sm font-medium">Au mois</span>
            <span className="font-display text-xl font-semibold">{chosen.month}{times && <span className="text-sm font-normal text-muted">{times}</span>}</span>
            <span className="block text-xs text-muted">sans engagement</span>
          </button>
        </div>
        {plan === "essentiel" && (
          <button type="button" aria-pressed={hosting === "moi"} onClick={() => setHosting("moi")} className={`${pill(hosting === "moi")} mt-2 w-full`}>
            <span className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">Je l&apos;héberge moi-même</span>
              <span className="font-display text-xl font-semibold">{HOSTING.selfYear}<span className="text-sm font-normal text-muted"> / an{times}</span></span>
            </span>
            <span className="block text-xs text-muted">Sur votre compte Netlify gratuit, à votre nom. On vous guide pas à pas.</span>
          </button>
        )}
      </fieldset>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm leading-snug">
        <input type="checkbox" checked={cgv} onChange={(e) => setCgv(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#ff5b1f]" />
        <span>
          J&apos;ai lu et j&apos;accepte les{" "}
          <Link href="/cgv" target="_blank" className="text-clic underline underline-offset-2">conditions générales de vente</Link>.
        </span>
      </label>
      <SubscribeButton retour={retour} offer={offer} hosting={hosting} plan={plan} accepted={cgv}
        label={`Payer ${total} + ${chosen.id === "essentiel" ? "hébergement" : `formule ${chosen.name}`}${times}`} />
    </div>
  );
}

/** Ouvre le paiement Stripe (site + formule). */
export function SubscribeButton({ retour, offer = "site", hosting = "an", plan = "essentiel", label = "Payer et mettre en ligne", accepted = false }: { retour?: string; offer?: OfferId; hosting?: HostingChoice; plan?: PlanId; label?: string; accepted?: boolean }) {
  const { busy, error, go } = useRedirect("/api/abonnement/paiement", { retour, offer, hosting, plan, cgv: accepted });
  return (
    <div>
      <button onClick={go} disabled={busy || !accepted}
        className="w-full rounded-full bg-clic px-6 py-4 text-base font-semibold text-onclic transition hover:bg-clic-dark disabled:opacity-60">
        {busy ? "Ouverture du paiement…" : label}
      </button>
      {!accepted && <p className="mt-2 text-center text-xs text-muted">Cochez la case ci-dessus pour continuer.</p>}
      {error && <p role="alert" className="mt-3 text-center text-sm text-red-400">{error}</p>}
    </div>
  );
}

/** Ouvre l'espace Stripe pour gérer ou résilier l'abonnement. */
export function ManageButton({ className = "" }: { className?: string }) {
  const { busy, error, go } = useRedirect("/api/abonnement/gerer");
  return (
    <>
      <button onClick={go} disabled={busy} className={className || "underline underline-offset-4"}>
        {busy ? "Ouverture…" : "Gérer ma formule"}
      </button>
      {error && <span role="alert" className="ml-2 text-sm text-red-400">{error}</span>}
    </>
  );
}

/** Pass essai à 1 € : 1 site créé par l'IA + 3 modifications par l'IA (paiement unique). */
export function TrialPassButton({ retour, className }: { retour?: string; className?: string }) {
  const { busy, error, go } = useRedirect("/api/pass-essai", { retour });
  return (
    <div>
      <button type="button" onClick={go} disabled={busy}
        className={className ?? "w-full rounded-full bg-clic px-5 py-3 font-medium text-onclic disabled:opacity-60"}>
        {busy ? "Ouverture du paiement…" : `Essayer pour ${TRIAL_PASS.price}`}
      </button>
      <p className="mt-2 text-center text-xs text-muted">{TRIAL_PASS.sites} site créé par l&apos;IA + {TRIAL_PASS.edits} modifications par l&apos;IA. Paiement unique, sans abonnement.</p>
      {error && <p role="alert" className="mt-2 text-center text-sm text-red-300">{error}</p>}
    </div>
  );
}
