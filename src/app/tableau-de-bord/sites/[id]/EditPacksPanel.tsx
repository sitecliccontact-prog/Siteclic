"use client";

import { useEffect, useState } from "react";
import { EDIT_PACKS, EDITS_PER_SITE, type EditPackId } from "@/lib/pricing";

type State = { left?: number | null; total?: number | null; bought?: number; payment?: boolean };

/** Onglet « Packs IA » de l'éditeur : modifications par l'IA restantes + packs à racheter (décidés le 08/12). */
export function EditPacksPanel({ id }: { id: string }) {
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState<EditPackId | null>(null);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<EditPackId>("m100");

  useEffect(() => {
    fetch("/api/pack-modifs").then((r) => r.json()).then(setState).catch(() => setState({}));
  }, []);

  async function buy(pack: EditPackId) {
    setBusy(pack);
    setError("");
    const res = await fetch("/api/pack-modifs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack, retour: `/tableau-de-bord/sites/${id}` }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok && data?.url) { window.location.href = data.url; return; }
    setError(data?.error || "Une erreur est survenue. Réessayez dans un instant.");
    setBusy(null);
  }

  const pack = EDIT_PACKS.find((p) => p.id === chosen) ?? EDIT_PACKS[2];

  return (
    <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-10">
      <div className="rounded-3xl border border-line bg-card p-5">
        <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">Vos modifications par l&apos;IA</p>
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
        <button type="button" onClick={() => buy(pack.id)} disabled={busy !== null || state?.payment === false}
          className="mt-5 w-full rounded-full bg-clic px-6 py-4 text-base font-semibold text-white transition hover:bg-clic-dark disabled:opacity-60">
          {busy ? "Ouverture du paiement…" : `Acheter ${pack.edits.toLocaleString("fr-FR")} modifications · ${pack.price}`}
        </button>
        {state?.payment === false && <p className="mt-2 text-center text-xs text-muted">Le paiement ouvre très bientôt.</p>}
        {error && <p role="alert" className="mt-3 text-center text-sm text-red-400">{error}</p>}
        <p className="mt-3 text-center text-xs text-muted">Paiement sécurisé par Stripe. Carte bancaire, Apple Pay, Google Pay.</p>
      </div>
    </div>
  );
}
