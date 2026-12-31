"use client";

import { useEffect, useRef, useState } from "react";

const SRC = "/videos/comment-ca-marche.mp4";
const POSTER = "/videos/comment-ca-marche.jpg";

/** La vidéo « Comment ça marche » (1 min, musique, sans voix) : l'image ouvre la vidéo en grand. */
export function HowItWorksVideo({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div id="video" className="scroll-mt-24">
      {compact ? (
        <button type="button" onClick={() => setOpen(true)} className="press mt-7 flex items-center gap-3 rounded-full border border-ink/25 py-2 pl-2 pr-6 font-medium hover:border-ink">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-clic text-onclic"><PlayIcon /></span>
          Voir la vidéo (1 minute)
        </button>
      ) : <button
        type="button"
        onClick={() => setOpen(true)}
        className="press group relative mx-auto block w-full max-w-[300px] overflow-hidden rounded-[2rem] border border-line text-left"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={POSTER} alt="" width={540} height={960} loading="lazy" className="block h-auto w-full" />
        <span className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-[1.4rem] bg-ink p-3 font-medium text-cream">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-clic text-onclic"><PlayIcon /></span>
          Voir la vidéo (1 minute)
        </span>
      </button>}
      {open && <VideoModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function VideoModal({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // Ouverte par un clic : on essaie avec le son, sinon on lance sans le son (bouton pour l'activer).
    v.muted = false;
    v.play()
      .then(() => setMuted(false))
      .catch(() => {
        v.muted = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (v.paused) v.play().catch(() => {});
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vidéo : comment ça marche"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="relative h-full max-h-[92vh] w-auto" onClick={(e) => e.stopPropagation()}>
        <video
          ref={ref}
          src={SRC}
          poster={POSTER}
          playsInline
          controls
          muted={muted}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          className="h-full max-h-[92vh] w-auto max-w-[calc(100vw-1.5rem)] rounded-3xl bg-black object-contain"
        />
        <div className="absolute right-3 top-3 flex gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white backdrop-blur hover:bg-black/80"
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
            {muted ? "Activer le son" : "Couper le son"}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la vidéo"
            className="grid h-9 w-9 place-items-center rounded-full bg-black/60 text-xl leading-none text-white backdrop-blur hover:bg-black/80"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

function PlayIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

function SoundOnIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

function SoundOffIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
      <path d="m17 9 5 6M22 9l-5 6" />
    </svg>
  );
}
