"use client";

import { useState } from "react";

/** « Partager l'aperçu » : envoie un lien secret qui montre le site sans le mettre en ligne. */
export function SharePreviewButton({ id, compact, className }: { id: string; compact?: boolean; className?: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${id}/partage`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Impossible de créer le lien.");
      if (navigator.share) {
        await navigator.share({ title: "Aperçu du site", text: "Voici l'aperçu du site :", url: data.url }).catch(() => {});
      } else {
        // Copie impossible (ordinateur, navigateur intégré…) : on montre le lien pour le copier à la main.
        const copied = await navigator.clipboard?.writeText(data.url).then(() => true, () => false);
        setMsg(copied ? "Lien copié ✓" : `Votre lien : ${data.url}`);
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Impossible de créer le lien.");
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(""), 15000);
    }
  }

  return (
    <span className="relative inline-flex shrink-0">
      <button onClick={share} disabled={busy}
        className={className ?? `rounded-full border border-white/20 font-medium hover:border-white/50 disabled:opacity-60 ${compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"}`}>
        {busy ? "…" : compact ? "Partager" : "Partager l'aperçu"}
      </button>
      {msg && <span className="absolute right-0 top-full z-50 mt-2 w-max max-w-[260px] select-all break-all rounded-xl bg-[#141417] px-3 py-2 text-xs text-[#f5f4f0] shadow-xl">{msg}</span>}
    </span>
  );
}
