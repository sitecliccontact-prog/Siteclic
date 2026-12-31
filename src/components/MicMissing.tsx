"use client";

import { useEffect, useState } from "react";

/** Jury n°11 : quand le navigateur ne sait pas dicter, le micro reste visible, grisé, et dit pourquoi. */
export function MicMissing({ className = "", side = "right" }: { className?: string; side?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 6000);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <span className={`${/absolute/.test(className) ? "" : "relative"} shrink-0 ${className}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Dictée indisponible sur ce navigateur"
        className="grid h-full min-h-10 w-full min-w-10 place-items-center rounded-full border border-line text-muted/50">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16" />
        </svg>
      </button>
      {open && (
        <span role="status" className={`absolute bottom-full z-30 mb-2 w-56 rounded-2xl border border-line bg-[#1c1c1f] px-3.5 py-2.5 text-left text-xs leading-relaxed text-[#f5f4f0] shadow-xl ${side === "right" ? "right-0" : "left-0"}`}>
          La dictée n&apos;est pas disponible sur ce navigateur. Essayez avec Google Chrome.
        </span>
      )}
    </span>
  );
}
