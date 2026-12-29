"use client";

import Link from "next/link";
import { useState } from "react";
import { celebrate } from "@/components/Celebration";
import { useUndoable } from "@/lib/hooks/useUndoable";

/* Jury 29/12 (2e passe) n°7 : répondre à une demande directement depuis « Mes sites ». */
export function ResaActions({ id, phone, status }: { id: string; phone: string; status: string }) {
  const [state, setState] = useState(status);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const undo = useUndoable();
  const call = `tel:${phone.replace(/[^\d+]/g, "")}`;

  async function answer(next: "confirmee" | "refusee") {
    setBusy(true);
    setNote("");
    const res = await fetch(`/api/reservations/${id}`, {
      method: "PATCH", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setNote("Ça n'est pas passé. Réessayez.");
    const d = await res.json().catch(() => ({}));
    setState(next);
    if (next === "confirmee") celebrate("Réservation confirmée");
    setNote(d.refundFailed ? "Le remboursement n'est pas passé : ouvrez « Tout voir » pour le refaire."
      : d.mailed ? "✉️ Client prévenu par e-mail." : "Pas d'e-mail envoyé : appelez le client pour le prévenir.");
  }

  return (
    <div className="mt-4">
      {undo.waiting ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-4 py-2.5 text-sm" role="status">
          <span>Refusée. Envoi dans 5 secondes…</span>
          <button type="button" onClick={undo.cancel} className="rounded-full bg-ink px-4 py-2 font-medium text-cream">Annuler</button>
        </div>
      ) : state === "nouvelle" ? (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={busy} onClick={() => answer("confirmee")} className="rounded-full bg-clic py-3 font-medium text-onclic disabled:opacity-50">✓ Confirmer</button>
          <button type="button" disabled={busy} onClick={() => undo.start(() => answer("refusee"))} className="rounded-full border border-line py-3 font-medium disabled:opacity-50">Refuser</button>
        </div>
      ) : state !== status && (
        <p className="text-sm font-medium">{state === "confirmee" ? "✓ Confirmée" : "Refusée"}</p>
      )}
      {note && <p role="status" className="mt-2 text-sm text-muted">{note}</p>}
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
        <a href={call} className="py-1 underline underline-offset-4">Appeler · {phone}</a>
        {state === "refusee" && <Link href="/tableau-de-bord/reservations" className="py-1 underline underline-offset-4">Voir les réservations</Link>}
      </p>
    </div>
  );
}
