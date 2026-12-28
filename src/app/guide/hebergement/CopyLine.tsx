"use client";

import { useState } from "react";

export function CopyLine({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="rounded-2xl border border-white/15 bg-white/[.04] p-4">
      <p className="break-words text-[15px] leading-relaxed text-white/90">{text}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); })}
          className="rounded-full border border-white/20 py-3 text-sm font-medium">{done ? "Copié ✓" : "Copier"}</button>
        <a href={`sms:?&body=${encodeURIComponent(text)}`} className="rounded-full bg-[#ff5b1f] py-3 text-center text-sm font-semibold text-onclic">Envoyer par SMS</a>
      </div>
    </div>
  );
}
