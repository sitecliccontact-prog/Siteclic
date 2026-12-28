"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { lastError } from "@/lib/last-error";
import { CONTACT_EMAIL } from "@/components/ContactTeam";

/* « Signaler un problème » : le commerçant écrit son souci en une phrase.
   SiteClic joint tout seul la page, l'appareil et la dernière erreur vue, puis répond sous 48 h ouvrées. */

function deviceLabel() {
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iPhone/iPad" : /Windows/i.test(ua) ? "Windows" : /Mac/i.test(ua) ? "Mac" : "Autre";
  const browser = /SamsungBrowser/i.test(ua) ? "Samsung Internet" : /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "navigateur";
  const app = window.matchMedia?.("(display-mode: standalone)").matches ? " · appli installée" : "";
  return `${os} · ${browser}${app} · écran ${window.innerWidth}×${window.innerHeight}`;
}

/** La fenêtre (fond « Nuit »), ouverte par n'importe quel bouton. */
export function ReportProblemSheet({ onClose, site = "" }: { onClose: () => void; site?: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [err] = useState(() => lastError());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function send() {
    if (message.trim().length < 3 || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/signaler", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: message.trim(), site, page: location.pathname, device: deviceLabel(), lastError: err }),
      });
      const data = (await res.json().catch(() => ({}))) as { ticket?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "L'envoi n'a pas marché.");
      setDone(data.ticket ?? "");
    } catch (e) {
      setError(e instanceof Error && !/fetch/i.test(e.message) ? e.message : `La connexion a coupé. Réessayez, ou écrivez à ${CONTACT_EMAIL}.`);
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Signaler un problème" onClick={(e) => e.stopPropagation()}
        className="rise w-full max-w-md rounded-t-[28px] border border-white/10 bg-[#141417] p-6 text-[#f5f4f0] shadow-2xl sm:rounded-[28px]">
        {done !== null ? (
          <div className="py-2 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#ff5b1f] text-2xl text-onclic" aria-hidden>✓</span>
            <h2 className="mt-5 text-2xl font-semibold tracking-tight">C&apos;est bien reçu.</h2>
            {done && <p className="mt-2 text-sm text-white/60">Votre numéro : <strong className="text-white">{done}</strong></p>}
            <p className="mt-4 text-white/75">Nous vous répondons <strong className="text-white">sous 48 heures ouvrées</strong> au plus tard, par e-mail. Un accusé de réception vient de vous être envoyé.</p>
            <button onClick={onClose} className="mt-7 w-full rounded-full bg-[#ff5b1f] px-6 py-3.5 font-medium text-onclic">Fermer</button>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-[#ff5b1f]">Signaler un problème</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight">Qu&apos;est-ce qui ne marche pas&nbsp;?</h2>
              </div>
              <button onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 text-white/70">✕</button>
            </div>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} autoFocus maxLength={3000}
              placeholder="Ex. : quand j'appuie sur « Mettre en ligne », rien ne se passe."
              className="mt-5 w-full resize-none rounded-2xl border border-white/10 bg-white/[.04] px-4 py-3 text-base text-white placeholder:text-white/35 focus:border-[#ff5b1f]/70 focus:outline-none" />
            <div className="mt-3 rounded-2xl bg-white/[.03] px-4 py-3 text-xs leading-relaxed text-white/55">
              <p className="text-white/75">Envoyé automatiquement avec votre message :</p>
              <p className="mt-1">• la page où vous êtes{site ? ` et votre site (${site})` : ""}</p>
              <p>• votre appareil (téléphone ou ordinateur)</p>
              <p>• {err ? <>la dernière erreur affichée : <span className="text-white/75">{err}</span></> : "la dernière erreur affichée (aucune pour l'instant)"}</p>
            </div>
            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
            <button onClick={send} disabled={busy || message.trim().length < 3}
              className="mt-5 w-full rounded-full bg-[#ff5b1f] px-6 py-3.5 font-medium text-onclic transition disabled:opacity-40">
              {busy ? "Envoi…" : "Envoyer"}
            </button>
            <p className="mt-3 text-center text-xs text-white/45">Réponse sous 48 h ouvrées · ou écrivez à {CONTACT_EMAIL}</p>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Carte de l'écran « Mes sites ». */
export function ReportProblemCard() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}
        className="group flex w-full items-center gap-4 rounded-3xl border border-line bg-card/80 p-5 text-left backdrop-blur transition hover:-translate-y-0.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-onclic" style={{ backgroundColor: "#ff5b1f" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 9v4M12 17h.01" /><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Signaler un problème</span>
          <span className="mt-0.5 block text-sm text-muted">Une phrase suffit : on reçoit tout seul les détails. Réponse sous 48 h ouvrées.</span>
        </span>
        <span className="transition group-hover:translate-x-0.5" style={{ color: "#ff5b1f" }} aria-hidden>→</span>
      </button>
      {open && <ReportProblemSheet onClose={() => setOpen(false)} />}
    </>
  );
}
