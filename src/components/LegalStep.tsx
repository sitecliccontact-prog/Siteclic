"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CompanyHit } from "@/lib/site/company-lookup";

export type SiteLegal = { company: string; form: string; siret: string; address: string; director: string };

type Props = {
  id: string;
  /** Nom du commerce, pour lancer la recherche tout de suite. */
  brand: string;
  /** Adresse du site : sert à mettre en premier l'entreprise de la bonne ville. */
  city: string;
  current: SiteLegal | null;
  /** Texte du bouton d'après (« Mettre en ligne » ou « Enregistrer »). */
  then: string;
  onDone: (legal: SiteLegal) => void;
  onClose: () => void;
};

const EMPTY: SiteLegal = { company: "", form: "", siret: "", address: "", director: "" };
const spaced = (s: string) => s.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, "$1 $2 $3 $4");

/** Étape « Qui est derrière ce site ? » : une seule case, l'annuaire officiel trouve le reste, le commerçant confirme. */
export function LegalStep({ id, brand, city, current, then, onDone, onClose }: Props) {
  const [q, setQ] = useState(current?.siret || brand);
  const [hits, setHits] = useState<CompanyHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const asked = useRef("");

  async function search(term: string) {
    const t = term.trim();
    if (t.length < 2 || t === asked.current) return;
    asked.current = t;
    setSearching(true);
    setError("");
    const res = await fetch(`/api/entreprise?q=${encodeURIComponent(t)}`).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setSearching(false);
    if (!res?.ok) return setError(data.error || "La recherche n'a pas marché. Réessayez.");
    const list = (data.results ?? []) as CompanyHit[];
    // L'entreprise de la ville du site d'abord.
    const town = city.toLowerCase();
    setHits([...list].sort((a, b) => Number(Boolean(b.city) && town.includes(b.city.toLowerCase())) - Number(Boolean(a.city) && town.includes(a.city.toLowerCase()))));
  }

  // Recherche automatique au premier affichage, puis à chaque pause de frappe.
  useEffect(() => {
    const t = setTimeout(() => void search(q), asked.current ? 600 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  async function choose(legal: SiteLegal) {
    setSaving(true);
    setError("");
    const res = await fetch(`/api/sites/${id}/reglages`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ legal }),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) return setError("Enregistrement impossible. Réessayez.");
    onDone(legal);
  }

  // Affichée au-dessus de tout (bulles d'aide et d'assistant comprises), hors de la barre du haut.
  return createPortal(
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className="rise max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#141417] p-7 text-[#f5f4f0] shadow-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#ff5b1f]">Mentions légales</p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight">C&apos;est bien vous&nbsp;?</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-white/60">
          La loi demande d&apos;afficher qui est derrière le site. On a cherché votre commerce dans l&apos;annuaire officiel des entreprises : touchez le vôtre, on écrit la page pour vous.
        </p>

        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={120} placeholder="Nom du commerce ou numéro SIRET"
          className="mt-5 w-full rounded-2xl border border-white/15 bg-black/40 px-4 py-3 text-[15px] outline-none focus:border-[#ff5b1f]" />

        <div className="mt-3 grid gap-2">
          {searching && <p className="py-3 text-center text-sm text-white/50">Recherche…</p>}
          {!searching && hits?.map((h) => (
            <button key={h.siret} type="button" disabled={saving} onClick={() => choose({ company: h.company, form: h.form, siret: h.siret, address: h.address, director: h.director })}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition hover:border-[#ff5b1f] disabled:opacity-50">
              <span className="block font-medium">{h.company}{h.form ? <span className="text-white/50"> · {h.form}</span> : null}</span>
              <span className="mt-1 block text-[13px] text-white/55">{h.address}</span>
              <span className="mt-1 block text-[12px] text-white/40">SIRET {spaced(h.siret)}</span>
              <span className="mt-3 inline-block rounded-full bg-[#ff5b1f] px-4 py-1.5 text-[13px] font-medium text-onclic">C&apos;est moi · {then}</span>
            </button>
          ))}
          {!searching && hits?.length === 0 && (
            <p className="py-2 text-center text-sm text-white/55">Rien trouvé. Essayez avec le nom écrit sur votre Kbis, ou votre numéro SIRET.</p>
          )}
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-5 flex justify-between border-t border-white/10 pt-4 text-sm">
          <button onClick={onClose} className="text-white/60 hover:text-white">Retour</button>
          <button disabled={saving} onClick={() => choose(current && current.company ? current : EMPTY)} className="text-white/45 underline underline-offset-4 hover:text-white/70">
            {current?.company ? "Garder l'actuelle" : "Pas encore d'entreprise, passer"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
