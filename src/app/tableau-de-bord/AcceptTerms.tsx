"use client";

import Link from "next/link";
import { useState } from "react";

/* Écran « J'accepte » : affiché une fois (et de nouveau seulement si les conditions changent).
   Court et lisible ; le texte complet est sur /cgv. */
export function AcceptTerms({ version }: { version: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (done) return null;

  async function accept() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/conditions", { method: "POST" }).catch(() => null);
    setBusy(false);
    if (res?.ok) setDone(true);
    else setError("Ça n'a pas marché. Vérifiez votre connexion et réessayez.");
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="cgu-titre">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#0d0d0f] p-6 text-[#f5f4f0] shadow-2xl">
        <p className="text-xs font-semibold uppercase tracking-[.2em]" style={{ color: "#ff5b1f" }}>Avant de continuer</p>
        <h2 id="cgu-titre" className="mt-2 text-2xl font-semibold tracking-tight">Conditions d&apos;utilisation</h2>
        <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-white/75">
          <li>• L&apos;IA peut se tromper : vérifiez votre site, et regardez vos réservations chaque jour dans votre espace.</li>
          <li>• Vos clients voient que l&apos;assistant est une IA (« Réserver en parlant à l&apos;IA »).</li>
          <li>• SiteClic n&apos;est pas responsable d&apos;une réservation manquée ou d&apos;une panne (au plus : ce que vous avez payé sur 12 mois).</li>
          <li>• Vous êtes responsable de ce que vous publiez.</li>
        </ul>
        <p className="mt-4 text-xs text-white/50">
          Le détail est dans les <Link href="/cgv" target="_blank" className="underline underline-offset-4">conditions générales</Link> (version du {version}).
        </p>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        <button type="button" onClick={accept} disabled={busy}
          className="mt-5 w-full rounded-full py-3.5 text-base font-semibold text-onclic transition active:scale-[.98] disabled:opacity-60"
          style={{ backgroundColor: "#ff5b1f" }}>
          {busy ? "Un instant…" : "J'accepte"}
        </button>
      </div>
    </div>
  );
}
