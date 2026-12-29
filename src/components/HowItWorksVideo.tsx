"use client";

import { useEffect, useRef, useState } from "react";

const SRC = "/videos/comment-ca-marche.mp4";
const POSTER = "/videos/comment-ca-marche.jpg";

/** Bloc « Comment ça marche » en bas de l'accueil : un bouton ouvre la vidéo (1 min, musique, sans voix). */
export function HowItWorksVideo() {
  const [open, setOpen] = useState(false);

  return (
    <section id="video" className="scroll-mt-20 px-5 pb-16">
      <div className="mx-auto grid max-w-6xl items-center gap-10 overflow-hidden rounded-[2.5rem] border border-line bg-card bg-[radial-gradient(ellipse_at_top_left,rgba(255,91,31,.18),transparent_60%)] p-8 sm:p-12 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-clic">En vidéo · 1 minute · sans le son</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Comment ça marche&nbsp;?</h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">
            De la description de votre commerce à la mise en ligne : regardez SiteClic en action. Tout est écrit à l&apos;écran, pas besoin du son.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-clic py-3 pl-3 pr-7 font-medium text-onclic shadow-[0_10px_30px_-10px_rgba(255,91,31,.7)] transition hover:bg-clic-dark"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20">
              <PlayIcon />
            </span>
            Comment ça marche
          </button>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Lancer la vidéo Comment ça marche"
          className="group relative mx-auto block w-full max-w-[230px] overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={POSTER} alt="" width={720} height={1280} loading="lazy" className="aspect-[9/16] w-full object-cover transition duration-500 group-hover:scale-105" />
          <span className="absolute inset-0 grid place-items-center bg-black/25 transition group-hover:bg-black/10">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-clic text-onclic shadow-[0_10px_30px_-5px_rgba(255,91,31,.8)]">
              <PlayIcon size={26} />
            </span>
          </span>
        </button>
      </div>
      {open && <VideoModal onClose={() => setOpen(false)} />}
    </section>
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
