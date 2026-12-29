"use client";

import { useEffect } from "react";
import { reportIncident } from "@/lib/report-incident";

/** Panne sur le site d'un commerçant : message pour son visiteur, pas pour le commerçant (jury 29/12 n°48). */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { reportIncident(error.message || "Écran d'erreur (site client)"); }, [error]);
  return (
    <main className="grid min-h-dvh place-items-center bg-[#0b0b0d] px-6 text-center text-[#f5f4f0]">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Cette page n&apos;a pas pu s&apos;ouvrir</h1>
        <p className="mt-3 text-white/60">C&apos;est passager. Réessayez dans un instant.</p>
        <button onClick={reset} className="mt-7 rounded-full bg-[#f5f4f0] px-7 py-3.5 font-semibold text-[#0b0b0d]">Réessayer</button>
      </div>
    </main>
  );
}
