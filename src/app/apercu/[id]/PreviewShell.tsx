"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { celebrate } from "@/components/Celebration";
import { PublishButton, type PublishState } from "@/components/PublishButton";
import { SharePreviewButton } from "@/components/SharePreviewButton";

/** Cadre de l'aperçu gratuit : bandeau SiteClic, filigrane, copie désactivée. */
export function PreviewShell({ id, publish, clean, children }: { id: string; publish: PublishState; clean: boolean; children: React.ReactNode }) {
  // Juste après la création : petite célébration, puis on retire « ?nouveau=1 » de l'adresse.
  const [found, setFound] = useState<[string, boolean][] | null>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(`sc_repris_${id}`) ?? "null");
      if (Array.isArray(saved)) setFound(saved);
    } catch {}
  }, [id]);
  const closeFound = () => { setFound(null); try { sessionStorage.removeItem(`sc_repris_${id}`); } catch {} };
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("nouveau") !== "1") return;
    url.searchParams.delete("nouveau");
    window.history.replaceState(null, "", url.pathname + url.search);
    const t = setTimeout(() => celebrate("Votre site est prêt", "big"), 350);
    return () => clearTimeout(t);
  }, []);
  return (
    <div
      className={`min-h-dvh ${clean ? "" : "select-none"}`}
      onContextMenu={(e) => { if (!clean) e.preventDefault(); }}
      onCopy={(e) => { if (!clean) e.preventDefault(); }}
      onDragStart={(e) => { if (!clean) e.preventDefault(); }}
    >
      <div className="sticky top-0 z-50 flex items-center gap-1.5 border-b border-white/10 bg-[#0b0b0d] px-2.5 py-2 text-[#f5f4f0] sm:gap-3 sm:px-4 sm:py-3">
        <Link href="/tableau-de-bord" aria-label="Mes sites" className="grid h-9 w-9 place-items-center rounded-full text-white/60 hover:text-white sm:h-auto sm:w-auto sm:text-sm">
          <svg className="sm:hidden" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 18l-6-6 6-6" /></svg>
          <span className="hidden sm:inline">← Mes sites</span>
        </Link>
        <p className="mx-auto hidden text-sm sm:block">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#ff5b1f]" />
          {clean ? "Aperçu de votre site" : "Aperçu gratuit de votre site"}
        </p>
        <Link href={`/tableau-de-bord/sites/${id}`} className="ml-auto inline-flex h-9 items-center rounded-full border border-white/20 px-3.5 text-[13px] font-medium hover:border-white/50 sm:ml-0 sm:h-auto sm:px-3 sm:py-1.5 sm:text-xs">
          Modifier
        </Link>
        {!publish.online && <SharePreviewButton id={id} compact iconOnPhone className="grid h-9 w-9 place-items-center rounded-full border border-white/20 text-xs font-medium hover:border-white/50 disabled:opacity-60 sm:h-auto sm:w-auto sm:px-3 sm:py-1.5" />}
        <PublishButton id={id} initial={publish} compact />
      </div>
      {found && (
        <div role="status" className="border-b border-white/10 bg-[#151517] px-4 py-4 text-sm text-[#f5f4f0]">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold">Ce que nous avons repris de votre ancien site</p>
              <button type="button" onClick={closeFound} aria-label="Fermer" className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg text-white/60 hover:text-white">×</button>
            </div>
            <ul className="mt-2 flex flex-wrap gap-2">
              {found.map(([label, ok]) => (
                <li key={label} className={`rounded-full border px-3 py-1 ${ok ? "border-white/15 text-white/85" : "border-[#ff5b1f]/60 text-[#ff8a5c]"}`}>{ok ? "✓ " : ""}{label}{ok ? "" : " : à compléter"}</li>
              ))}
            </ul>
            {found.some(([, ok]) => !ok) && <Link href={`/tableau-de-bord/sites/${id}?onglet=main`} className="mt-3 inline-block rounded-full bg-[#ff5b1f] px-4 py-2 font-medium text-onclic">Compléter</Link>}
          </div>
        </div>
      )}
      <div className="relative">
        {children}
        {!clean && <div aria-hidden className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          <div className="absolute -inset-[50%] flex rotate-[-24deg] flex-wrap content-start gap-x-24 gap-y-28 opacity-[0.07]">
            {Array.from({ length: 400 }).map((_, i) => (
              <span key={i} className="whitespace-nowrap text-2xl font-black uppercase tracking-[0.2em] text-[#808080]">
                Aperçu SiteClic
              </span>
            ))}
          </div>
        </div>}
      </div>
    </div>
  );
}
