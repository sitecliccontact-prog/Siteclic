"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** « Réessayer » : relit la page sans la recharger en entier. */
export function RetryButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <button type="button" disabled={busy} onClick={() => start(() => router.refresh())}
      className={`rounded-full bg-clic px-5 py-2.5 text-sm font-medium text-onclic transition hover:bg-clic-dark disabled:opacity-60 ${className}`}>
      {busy ? "Nouvel essai…" : "Réessayer"}
    </button>
  );
}

/** Une liste n'a pas pu être lue : on le dit, sans jamais laisser croire qu'elle est vide. */
export function LoadFailed({ title, text }: { title: string; text: string }) {
  return (
    <div role="alert" className="mt-8 rounded-3xl border border-line bg-card p-6">
      <p className="font-display text-xl font-semibold">{title}</p>
      <p className="mt-2 max-w-lg leading-relaxed text-muted">{text}</p>
      <RetryButton className="mt-5" />
    </div>
  );
}
