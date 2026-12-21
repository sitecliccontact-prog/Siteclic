"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ManageButton } from "@/components/BillingButtons";
import { EDIT_PACKS, EDITS_PER_SITE, PLANS, type EditPackId } from "@/lib/pricing";
import { QtyStepper } from "@/components/QtyStepper";
import { AiOfferCard } from "./AiOfferCard";
import { VideoPacksCard } from "./VideoPacksCard";

const BIG = EDIT_PACKS[EDIT_PACKS.length - 1];

type State = { left?: number | null; total?: number | null; bought?: number; payment?: boolean; plan?: string | null; team?: boolean };

/** Onglet « Packs » de l'éditeur (08/12) : UN seul endroit pour tout ce qui s'achète.
    1. La formule (Hébergement / Pro / Premium), 2. les packs de modifications par l'IA, 3. les packs de l'assistant de réservation,
    4. les packs de vidéos IA du Mode cinéma. */
export function EditPacksPanel({ id }: { id: string }) {
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState<EditPackId | null>(null);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<EditPackId>("m100");
  // Le plus grand pack (1 000) se prend en plusieurs tranches : 69 € les 1 000, 690 € les 10 000…
  const [qty, setQty] = useState(1);

  useEffect(() => {
    fetch("/api/pack-modifs").then((r) => r.json()).then(setState).catch(() => setState({}));
  }, []);

  async function buy(pack: EditPackId) {
    setBusy(pack);
    setError("");
    const res = await fetch("/api/pack-modifs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack, retour, qty: pack === BIG.id ? qty : 1 }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok && data?.url) { window.location.href = data.url; return; }
    setError(data?.error || "Une erreur est survenue. Réessayez dans un instant.");
    setBusy(null);
  }

  const pack = EDIT_PACKS.find((p) => p.id === chosen) ?? EDIT_PACKS[2];
  const big = pack.id === BIG.id;
  const n = big ? qty : 1;

  const retour = `/tableau-de-bord/sites/${id}?onglet=packs`;
  const current = state?.plan ?? null;

  return (
    <div className="flex-1 space-y-8 overflow-y-auto p-4 pb-10">
      {/* Jury-500 n°241 : une seule phrase en haut, au lieu de la répéter sur chaque carte. */}
      {state?.payment === false && !state?.team && (
        <p className="rounded-2xl bg-sand px-4 py-3 text-center text-sm text-ink">Le paiement en ligne ouvre bientôt. En attendant, tout est inclus : écrivez-nous si vous avez besoin de plus.</p>
      )}
      <section>
        <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">1 · Ma formule</p>
        <p className="mt-1 text-sm text-muted">Pour garder votre site en ligne. Vous n&apos;en prenez qu&apos;une : Pro et Premium comprennent déjà l&apos;hébergement.</p>
        <div className="mt-4 space-y-3">
          {PLANS.map((p) => {
            const mine = current === p.id;
            return (
              <div key={p.id} className={`rounded-2xl border p-4 ${mine ? "border-clic bg-clic/10" : p.highlight ? "border-clic/50 bg-card" : "border-line bg-card"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {p.name}
                      {mine && <span className="rounded-full bg-clic px-2 py-0.5 text-[10px] font-semibold text-white">Ma formule</span>}
                      {!mine && p.highlight && <span className="rounded-full border border-clic/60 px-2 py-0.5 text-[10px] font-semibold text-clic">Le plus choisi</span>}
                    </p>
                    {p.included && <p className="mt-0.5 text-[11px] font-semibold text-clic">✓ {p.included}</p>}
                    <p className="mt-1 text-xs text-muted">{p.tagline}</p>
                  </div>
                  <p className="shrink-0 text-right">
                    <span className="font-display text-2xl font-semibold tracking-tight">{p.month}</span>
                    <span className="block text-[11px] text-muted">par mois</span>
                  </p>
                </div>
                <ul className="mt-3 space-y-1 text-xs text-muted">
                  {p.features.slice(0, 4).map((f) => <li key={f}>✓ {f}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
        {state?.team ? (
          <p className="mt-3 text-center text-xs text-muted">Compte SiteClic : tout est débloqué.</p>
        ) : current ? (
          <ManageButton className="mt-4 w-full rounded-full border border-line px-5 py-3 font-medium hover:border-ink/40" />
        ) : state?.payment === false ? null : (
          <Link href={`/abonnement?retour=${encodeURIComponent(retour)}`} className="mt-4 block w-full rounded-full bg-clic px-6 py-4 text-center text-base font-semibold text-white">
            Choisir ma formule
          </Link>
        )}
      </section>

      <section className="space-y-5">
      <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">2 · Modifications par l&apos;IA</p>
      <div className="rounded-3xl border border-line bg-card p-5">
        <p className="text-xs font-medium text-muted">Il vous reste</p>
        {state === null ? (
          <p className="mt-3 text-sm text-muted">Un instant…</p>
        ) : state.left === null ? (
          <p className="mt-3 font-display text-3xl font-semibold">Sans limite</p>
        ) : typeof state.left === "number" ? (
          <>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-5xl font-semibold tracking-tight">{state.left}</span>
              <span className="text-muted">restantes{state.total ? ` sur ${state.total}` : ""}</span>
            </p>
            {!!state.total && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-clic" style={{ width: `${Math.min(100, (state.left / state.total) * 100)}%` }} />
              </div>
            )}
          </>
        ) : (
          <p className="mt-3 text-sm text-muted">Impossible de lire le compteur pour le moment.</p>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Chaque site acheté comprend {EDITS_PER_SITE} modifications par l&apos;IA. Les modifications faites vous-même, dans « Modifier moi-même », sont toujours illimitées.
        </p>
      </div>

      <div>
        <p className="font-display text-xl font-semibold">Recharger</p>
        <p className="mt-1 text-sm text-muted">Paiement unique. Vos modifications ne périment jamais. Plus le pack est grand, moins c&apos;est cher.</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {EDIT_PACKS.map((p, i) => (
            <button key={p.id} type="button" aria-pressed={chosen === p.id} onClick={() => setChosen(p.id)}
              className={`relative rounded-2xl border p-4 text-left transition ${i === EDIT_PACKS.length - 1 ? "col-span-2" : ""} ${chosen === p.id ? "border-clic bg-clic/10" : "border-line bg-card hover:border-ink/30"}`}>
              {p.highlight && <span className="absolute -top-2.5 right-3 rounded-full bg-clic px-2 py-0.5 text-[10px] font-semibold text-white">Le plus pris</span>}
              <span className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-semibold tracking-tight">{p.edits.toLocaleString("fr-FR")}</span>
                <span className="text-xs text-muted">modifs</span>
              </span>
              <span className="mt-1 block font-display text-xl font-semibold text-clic">{p.price}</span>
              <span className="block text-[11px] text-muted">{p.note}</span>
            </button>
          ))}
        </div>
        {big && <QtyStepper qty={qty} setQty={setQty} unit={BIG.edits} cents={BIG.cents} label="modifications" />}
        <button type="button" onClick={() => buy(pack.id)} disabled={busy !== null || state?.payment === false}
          className="mt-5 w-full rounded-full bg-clic px-6 py-4 text-base font-semibold text-white transition hover:bg-clic-dark disabled:opacity-60">
          {busy ? "Ouverture du paiement…" : `Acheter ${(pack.edits * n).toLocaleString("fr-FR")} modifications · ${n > 1 ? `${((pack.cents * n) / 100).toLocaleString("fr-FR")} €` : pack.price}`}
        </button>
        {error && <p role="alert" className="mt-3 text-center text-sm text-red-400">{error}</p>}
        <p className="mt-3 text-center text-xs text-muted">Paiement sécurisé par Stripe. Carte bancaire, Apple Pay, Google Pay.</p>
      </div>
      </section>

      <section>
        <p className="mb-3 text-xs font-medium uppercase tracking-[.2em] text-clic">3 · Assistant de réservation</p>
        <AiOfferCard id={id} quiet />
      </section>

      <section>
        <p className="mb-3 text-xs font-medium uppercase tracking-[.2em] text-clic">4 · Vidéos IA du mode cinéma</p>
        <VideoPacksCard id={id} quiet />
      </section>
    </div>
  );
}
