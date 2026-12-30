"use client";

import { friendlyError } from "@/lib/errors";
import { useEffect, useRef, useState } from "react";
import { celebrate } from "./Celebration";
import { LegalStep, type SiteLegal } from "./LegalStep";

export type PublishState = {
  online: boolean; slug: string | null; hasChanges: boolean;
  /** Mentions légales déjà réglées (null = jamais demandé : on les demande à la première mise en ligne). */
  legal?: SiteLegal | null; brand?: string; city?: string;
};

type Props = {
  id: string;
  initial: PublishState;
  /** Appelé avant la publication (ex. pour enregistrer la dernière frappe). */
  beforePublish?: () => Promise<void>;
  onPublished?: () => void;
  compact?: boolean;
  /** Jury-500 n°106 : ce qui manque d'essentiel (téléphone, adresse, horaires), vérifié avant la 1re mise en ligne. */
  missing?: string[];
  /** Ouvre l'endroit où ajouter ce qui manque. */
  onFix?: () => void;
};

/** Bouton « Mettre en ligne » + fenêtre avec le lien du site à partager. */
export function PublishButton({ id, initial, beforePublish, onPublished, compact, missing = [], onFix }: Props) {
  const [state, setState] = useState(initial);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"publish" | "remove" | null>(null);
  const [error, setError] = useState("");
  const [justPublished, setJustPublished] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [legal, setLegal] = useState<SiteLegal | null>(initial.legal ?? null);
  const [legalStep, setLegalStep] = useState<"publish" | "edit" | null>(null);
  const [check, setCheck] = useState<"ask" | null>(null);
  const checked = useRef(false);

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => setState((s) => ({ ...s, hasChanges: initial.hasChanges || s.hasChanges })), [initial.hasChanges]);

  const url = state.slug ? `${origin}/s/${state.slug}` : "";
  const shownUrl = url.replace(/^https?:\/\//, "");

  async function publish(known = legal) {
    if (!state.online && missing.length && !checked.current) return setCheck("ask");
    // Première mise en ligne : on demande d'abord qui est derrière le site (mentions légales, une seule case).
    if (!known) return setLegalStep("publish");
    setBusy("publish");
    setError("");
    try {
      await beforePublish?.();
      const res = await fetch(`/api/sites/${id}/publier`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.status === 402) {
        window.location.href = `/abonnement?retour=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      if (!res.ok) throw new Error(data.error || "La mise en ligne n'a pas fonctionné.");
      setState({ online: true, slug: data.slug, hasChanges: false });
      setJustPublished(true);
      const first = !state.online;
      celebrate(first ? "Votre site est en ligne" : "Modifications publiées", first ? "big" : "small");
      setTimeout(() => setOpen(true), first ? 2300 : 0);
      onPublished?.();
    } catch (e) {
      setError(friendlyError(e, "La mise en ligne n'a pas fonctionné."));
      setOpen(true);
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    setBusy("remove");
    setError("");
    const res = await fetch(`/api/sites/${id}/publier`, { method: "DELETE" }).catch(() => null);
    setBusy(null);
    if (!res?.ok) return setError("Impossible de retirer le site. Réessayez.");
    setState((s) => ({ ...s, online: false }));
    setConfirmRemove(false);
    setOpen(false);
  }

  async function copy() {
    await navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    if (navigator.share) await navigator.share({ title: "Mon site", url }).catch(() => {});
    else copy();
  }

  const label = busy === "publish"
    ? "Mise en ligne…"
    : state.online
      ? state.hasChanges ? (compact ? "Publier" : "Publier les modifications") : "En ligne"
      : "Mettre en ligne";

  const list = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} et ${missing[missing.length - 1]}` : missing[0];
  return (
    <>
      <button
        onClick={() => (state.online && !state.hasChanges ? (setJustPublished(false), setOpen(true)) : publish())}
        disabled={busy !== null}
        className={`inline-flex shrink-0 items-center gap-2 rounded-full font-medium transition disabled:opacity-60 ${
          compact ? "h-9 px-3.5 text-[13px] sm:h-auto sm:py-1.5 sm:text-xs" : "px-4 py-2 text-sm"
        } ${state.online && !state.hasChanges ? "border border-white/15 bg-white/5 text-[#f5f4f0]" : "bg-[#ff5b1f] text-onclic hover:bg-[#e84a10]"}`}
      >
        {state.online && !state.hasChanges && <span className="h-2 w-2 rounded-full bg-emerald-400" />}
        {label}
      </button>

      {check === "ask" && (
        <div role="dialog" aria-modal="true" aria-label="Avant de publier" className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={() => setCheck(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b0b0d] p-6 text-[#f5f4f0]">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-clic">Avant de publier</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">Il manque {list}.</p>
            <p className="mt-2 text-sm text-white/60">Vos clients en ont besoin pour vous appeler ou venir. Ça prend 30 secondes.</p>
            <button type="button" onClick={() => { setCheck(null); onFix?.(); }} className="mt-5 w-full rounded-full bg-clic py-3 font-medium text-onclic">Ajouter maintenant</button>
            <button type="button" onClick={() => { checked.current = true; setCheck(null); void publish(); }} className="mt-2 w-full rounded-full border border-white/15 py-3 text-sm font-medium text-white/80">Publier quand même</button>
          </div>
        </div>
      )}
      {legalStep && (
        <LegalStep id={id} brand={initial.brand ?? ""} city={initial.city ?? ""} current={legal}
          then={legalStep === "publish" ? "mettre en ligne" : "enregistrer"}
          onClose={() => setLegalStep(null)}
          onDone={(l) => {
            setLegal(l);
            const next = legalStep;
            setLegalStep(null);
            if (next === "publish") void publish(l);
            else setOpen(true);
          }} />
      )}

      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()}
            className="rise w-full max-w-md select-text rounded-3xl border border-white/10 bg-[#141417] p-7 text-[#f5f4f0] shadow-2xl">
            {error && !state.online ? (
              <>
                <h2 className="font-display text-2xl font-bold tracking-tight">Pas encore en ligne</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-white/60">{error}</p>
                <button onClick={() => setOpen(false)} className="mt-6 w-full rounded-full bg-white/10 py-3 font-medium">Fermer</button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#ff5b1f]">
                  {justPublished ? "C'est en ligne" : "Votre site"}
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">
                  {justPublished ? "Votre site est visible par tous." : "Votre site est en ligne."}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-white/60">
                  Partagez ce lien à vos clients, sur Google, Instagram ou WhatsApp. C&apos;est celui-ci qu&apos;il faut envoyer, pas l&apos;adresse affichée en haut de l&apos;écran (elle ne marche que pour vous).
                </p>

                <div className="mt-6 flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 p-2 pl-4">
                  <span className="min-w-0 flex-1 truncate text-sm">{shownUrl}</span>
                  <button onClick={copy} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-medium hover:bg-white/15">
                    {copied ? "Copié ✓" : "Copier"}
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <a href={url} target="_blank" rel="noopener"
                    className="rounded-full bg-[#ff5b1f] py-3 text-center font-medium text-onclic hover:bg-[#e84a10]">
                    Voir mon site
                  </a>
                  <button onClick={share} className="rounded-full border border-white/15 py-3 font-medium hover:border-white/40">
                    Partager
                  </button>
                  {/* Jury 29/12 n°20 : le message est déjà écrit, il ne reste qu'à choisir à qui l'envoyer. */}
                  <a href={`https://wa.me/?text=${encodeURIComponent(`Bonjour ! Voici le site${initial.brand ? ` de ${initial.brand}` : " de notre commerce"} : ${url}`)}`} target="_blank" rel="noopener"
                    className="col-span-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 py-3 text-center font-medium text-emerald-300 hover:border-emerald-400/70">
                    Envoyer sur WhatsApp
                  </a>
                </div>

                {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

                <p className="mt-5 text-center text-[13px] text-white/45">
                  Mentions légales ajoutées en bas du site{legal?.company ? ` (${legal.company})` : ""}.{" "}
                  <button onClick={() => { setOpen(false); setLegalStep("edit"); }} className="underline underline-offset-4 hover:text-white/70">Modifier</button>
                </p>

                <div className="mt-6 border-t border-white/10 pt-4 text-center text-sm">
                  {confirmRemove ? (
                    <p className="text-white/60">
                      Votre site ne sera plus visible.{" "}
                      <button onClick={remove} disabled={busy !== null} className="font-medium text-red-400 underline underline-offset-4">
                        {busy === "remove" ? "Retrait…" : "Oui, le retirer"}
                      </button>{" "}
                      ·{" "}
                      <button onClick={() => setConfirmRemove(false)} className="underline underline-offset-4">Non</button>
                    </p>
                  ) : (
                    // Jury-500 n°113 : « Fermer » en grand, « Retirer d'Internet » loin en dessous (pas de toucher de travers).
                    <div>
                      <button onClick={() => setOpen(false)} className="w-full rounded-full border border-white/15 py-3 font-medium text-white/80 hover:text-white">Fermer</button>
                      <button onClick={() => setConfirmRemove(true)} className="mt-8 text-xs text-white/35 underline-offset-4 hover:text-white/70 hover:underline">
                        Retirer mon site d&apos;Internet
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
