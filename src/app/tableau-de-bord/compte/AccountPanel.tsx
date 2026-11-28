"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyError } from "@/lib/errors";

const card = "rounded-3xl border border-line bg-card/80 p-6 backdrop-blur";

export function AccountPanel({ emailNotify, emailReady }: { emailNotify: boolean; emailReady: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(emailNotify);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function toggle() {
    const next = !on;
    setOn(next);
    setSaving(true);
    setNote("");
    try {
      const res = await fetch("/api/compte", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emailNotify: next }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Réglage impossible.");
      setNote(next ? "C'est noté : vous recevrez un e-mail à chaque nouvelle demande." : "C'est noté : plus d'e-mails automatiques.");
    } catch (e) {
      setOn(!next);
      setNote(friendlyError(e, "Réglage impossible."));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/compte", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: typed.trim() }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Suppression impossible.");
      router.replace("/");
      router.refresh();
    } catch (e) {
      setErr(friendlyError(e, "Suppression impossible."));
      setBusy(false);
    }
  }

  return (
    <div className="mt-10 grid gap-4">
      <div className={card}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold">E-mails automatiques</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Un e-mail à chaque réservation, commande, rendez-vous ou candidature, et un petit bilan chaque lundi matin.
            </p>
          </div>
          <button role="switch" aria-checked={on} aria-label="E-mails automatiques" onClick={toggle} disabled={saving}
            className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-white/10"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
          </button>
        </div>
        {!emailReady && <p className="mt-3 text-xs text-muted/80">Les premiers e-mails partiront dès que SiteClic aura branché son adresse d&apos;envoi.</p>}
        {note && <p className="mt-3 text-sm text-ink/80">{note}</p>}
      </div>

      <div className={card}>
        <h2 className="font-display text-xl font-semibold">Mot de passe</h2>
        <p className="mt-1 text-sm text-muted">Choisissez-en un nouveau en quelques secondes.</p>
        <Link href="/nouveau-mot-de-passe" className="mt-4 inline-flex rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-ink">Changer mon mot de passe</Link>
      </div>

      <div className={card}>
        <h2 className="font-display text-xl font-semibold">Mes données</h2>
        <p className="mt-1 text-sm text-muted">Un fichier avec vos sites, vos réservations, vos commandes et vos inscrits.</p>
        <a href="/api/compte/export" className="mt-4 inline-flex rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-ink">Télécharger mes données</a>
      </div>

      <div id="supprimer" className="rounded-3xl border border-red-500/25 bg-red-500/[0.04] p-6">
        <h2 className="font-display text-xl font-semibold">Supprimer mon compte</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Vos sites sont retirés d&apos;Internet, et tout est effacé : photos, réservations, commandes, inscrits. Votre abonnement s&apos;arrête, plus rien n&apos;est prélevé. C&apos;est définitif.
        </p>
        {!open ? (
          <button onClick={() => setOpen(true)} className="mt-4 rounded-full border border-red-500/40 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/10">
            Supprimer mon compte…
          </button>
        ) : (
          <div className="mt-5">
            <label className="block text-sm text-ink/80" htmlFor="confirm">Pour confirmer, écrivez <b className="text-ink">SUPPRIMER</b> :</label>
            <input id="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters"
              className="mt-2 w-full rounded-2xl border border-line bg-black/30 px-4 py-3 text-base outline-none focus:border-red-400" />
            <div className="mt-4 flex flex-wrap gap-3">
              <button onClick={remove} disabled={busy || typed.trim() !== "SUPPRIMER"}
                className="rounded-full bg-red-500 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
                {busy ? "Suppression…" : "Supprimer définitivement"}
              </button>
              <button onClick={() => { setOpen(false); setTyped(""); setErr(""); }} className="rounded-full border border-line px-5 py-2.5 text-sm">Annuler</button>
            </div>
            {err && <p role="alert" className="mt-3 text-sm text-red-300">{err}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
