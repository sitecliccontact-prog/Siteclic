"use client";

import { useEffect, useState } from "react";
import { VIDEO_CREDITS, VIDEO_INCLUDED, VIDEO_PACKS, type VideoPackId } from "@/lib/pricing";

type State = { left?: number | null; total?: number | null; payment?: boolean; team?: boolean };

/** Packs de vidéos IA du Mode cinéma (09/12) : crédits rechargeables, sans abonnement. */
export function VideoPacksCard({ id, quiet = false }: { id: string; quiet?: boolean }) {
  const [state, setState] = useState<State | null>(null);
  const [chosen, setChosen] = useState<VideoPackId>("v13");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/pack-videos").then((r) => r.json()).then(setState).catch(() => setState({}));
  }, []);

  const pack = VIDEO_PACKS.find((p) => p.id === chosen) ?? VIDEO_PACKS[1];

  async function buy() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/pack-videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack: pack.id, retour: `/tableau-de-bord/sites/${id}?onglet=packs` }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (res?.ok && data?.url) { window.location.href = data.url; return; }
    setError(data?.error || "Une erreur est survenue. Réessayez dans un instant.");
    setBusy(false);
  }

  return (
    <div className="rounded-2xl border border-clic/40 bg-card p-4">
      <p className="text-[11px] font-medium uppercase tracking-[.2em] text-clic">Mode cinéma</p>
      <p className="mt-1 font-medium">Vidéos d&apos;ouverture par l&apos;IA</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Vous décrivez la vidéo, l&apos;IA la tourne et elle avance quand vos clients descendent sur le site.
        Un essai = {VIDEO_CREDITS.essai} crédit, une vidéo qualité max = {VIDEO_CREDITS.max} crédits. La formule Premium en comprend {VIDEO_INCLUDED}.
      </p>

      {state?.team ? (
        <p className="mt-2 text-sm text-muted">Compte SiteClic : illimité (tests).</p>
      ) : typeof state?.left === "number" ? (
        <p className="mt-3 text-sm">
          <span className="font-display text-2xl font-semibold tracking-tight">{state.left}</span>
          <span className="text-muted"> crédit{state.left > 1 ? "s" : ""} restant{state.left > 1 ? "s" : ""}</span>
        </p>
      ) : null}

      {!state?.team && (
        <>
          <div className="mt-3 grid gap-2">
            {VIDEO_PACKS.map((p) => (
              <button key={p.id} type="button" aria-pressed={chosen === p.id} onClick={() => setChosen(p.id)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${chosen === p.id ? "border-clic bg-clic/10" : p.highlight ? "border-clic/50" : "border-line hover:border-ink/40"}`}>
                <span>
                  <span className="block text-sm font-medium">{p.name}{p.highlight ? <span className="ml-2 rounded-full bg-clic px-2 py-0.5 text-[10px] text-onclic">Conseillé</span> : null}</span>
                  <span className="mt-0.5 block text-[11px] text-muted">{p.note} · {p.credits} crédits</span>
                </span>
                <span className="font-display text-2xl font-semibold tracking-tight">{p.price}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={buy} disabled={busy || state?.payment === false}
            className="mt-3 w-full rounded-full bg-clic px-5 py-3 text-sm font-semibold text-onclic disabled:opacity-60">
            {busy ? "Ouverture du paiement…" : `Acheter « ${pack.name} » · ${pack.price}`}
          </button>
          {state?.payment === false && !quiet && <p className="mt-2 text-center text-xs text-muted">Le paiement en ligne ouvre bientôt. En attendant, tout est inclus : écrivez-nous si vous avez besoin de plus.</p>}
          {error && <p role="alert" className="mt-2 text-center text-sm text-red-400">{error}</p>}
          <p className="mt-2 text-[11px] text-muted">Paiement une fois, sans abonnement. Les crédits ne périment pas.</p>
        </>
      )}
    </div>
  );
}
