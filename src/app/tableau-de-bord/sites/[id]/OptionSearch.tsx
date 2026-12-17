"use client";

import { useRef, useState } from "react";

/**
 * « Rechercher une option » : barre bien visible en haut de « Modifier moi-même ».
 * Elle lit les cartes affichées dans le panneau (blocs, options, outils) : toute
 * nouvelle carte ajoutée plus tard est trouvée automatiquement, sans liste à tenir à jour.
 */

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’'`-]/g, " ").replace(/\s+/g, " ").trim();

/** Mots que les commerçants tapent, et les mots qu'on trouve sur les cartes. */
const SYNONYMS: [RegExp, string[]][] = [
  [/^qr|^scan/, ["qr", "scanner"]],
  [/^cadeau|^bon$/, ["cadeau", "carte cadeau", "bon"]],
  [/^resa|^reserv|^table/, ["reserv", "table", "agenda"]],
  [/^prix|^tarif|^plat|^produit/, ["prix", "tarif", "categorie"]],
  [/^menu/, ["menu", "carte", "plat du jour", "ardoise"]],
  [/^tel|^phone|^numero|^adresse|^mail|^email/, ["contact", "telephone", "adresse", "e mail"]],
  [/^heure|^horaire|^ouvert|^ouverture|^ferme|^vacance|^conge/, ["horaires", "fermeture", "ouvert", "fetes"]],
  [/^couleur|^style|^theme|^fond|^design/, ["couleurs", "style", "relief", "photo de fond"]],
  [/^photo|^image|^galerie|^video/, ["photo", "video", "galerie"]],
  [/^insta|^facebook|^reseau|^whats/, ["instagram", "facebook", "whatsapp", "reseaux"]],
  [/^anglais|^langue|^tradu|^english/, ["anglais", "langues", "traduction"]],
  [/^avis|^note|^google|^etoile/, ["avis", "google", "note"]],
  [/^commande|^emporter|^livr|^click/, ["commande", "emporter", "livraison", "boutique"]],
  [/^fidel|^tampon/, ["fidelite", "tampons"]],
  [/^rdv|^rendez/, ["rendez vous", "prestations"]],
  [/^immo|^maison|^appart|^villa|^bien|^vente|^chantier|^projet|^realis|^portfolio|^paysag|^vitrine|^catalogue/, ["vitrine", "realisations", "biens"]],
  [/^stat|^visite/, ["statistiques", "visites"]],
  [/^supprim|^effacer/, ["supprimer"]],
  [/^promo|^reduc|^offre/, ["offre", "promo", "happy hour"]],
  [/^titre|^nom|^slogan|^accroche/, ["nom", "accroche", "titre", "signature"]],
  [/^question|^faq/, ["questions frequentes"]],
  [/^imprim|^affiche/, ["imprimer", "affiche", "carte a imprimer"]],
];

const QUICK = ["Horaires", "Photos", "Carte cadeau", "Réservation", "Couleurs", "Code à scanner"];

type Hit = { el: HTMLElement; title: string; text: string; score: number };

function ownText(el: Element | null) {
  if (!el) return "";
  const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
  return own || (el.textContent ?? "").trim();
}

function cardsIn(root: HTMLElement) {
  const all = Array.from(root.querySelectorAll<HTMLElement>(".rounded-2xl.bg-card"));
  // Seulement les cartes « du haut » (pas les petits encadrés à l'intérieur d'une carte), et visibles.
  // Les options rangées dans « Voir toutes les options » (fermé) sont trouvées aussi.
  return all.filter((el) => !el.parentElement?.closest(".rounded-2xl.bg-card") && (el.getClientRects().length > 0 || el.closest("details[data-more-options]")));
}

function search(root: HTMLElement, query: string): Hit[] {
  const words = norm(query).split(" ").filter((w) => w.length >= 2);
  if (!words.length) return [];
  const hits: Hit[] = [];
  for (const el of cardsIn(root)) {
    const titleEl = el.tagName === "DETAILS" ? el.querySelector("summary") : el.querySelector("p.font-medium:not(.uppercase)");
    const title = ownText(titleEl).slice(0, 70);
    if (!title) continue;
    const t = norm(title);
    const body = norm(el.textContent ?? "");
    let score = 0;
    let all = true;
    for (const w of words) {
      const alts = [w, ...SYNONYMS.filter(([re]) => re.test(w)).flatMap(([, s]) => s)];
      if (alts.some((a) => t.includes(a))) score += t.startsWith(w) ? 14 : 10;
      else if (alts.some((a) => body.includes(a))) score += Math.min(5, Math.max(...alts.map((a) => body.split(a).length - 1)));
      else all = false;
    }
    if (!all || !score) continue;
    const textEl = el.querySelector("p.text-xs");
    hits.push({ el, title, text: (textEl?.textContent ?? "").trim().slice(0, 90), score });
  }
  hits.sort((a, b) => b.score - a.score);
  // D'abord les cartes dont le titre correspond ; quelques autres seulement en complément.
  const inTitle = hits.filter((h) => h.score >= 10 * words.length);
  return [...inTitle, ...hits.filter((h) => !inTitle.includes(h)).slice(0, inTitle.length ? 2 : 6)].slice(0, 8);
}

export function OptionSearch({ root }: { root: React.RefObject<HTMLDivElement | null> }) {
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hits = q.trim() && root.current ? search(root.current, q) : [];

  function go(el: HTMLElement) {
    setQ("");
    input.current?.blur();
    if (el instanceof HTMLDetailsElement) el.open = true;
    const more = el.closest<HTMLDetailsElement>("details[data-more-options]");
    if (more) more.open = true;
    el.style.scrollMarginTop = "88px";
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.animate(
      [{ boxShadow: "0 0 0 0 rgba(255,91,31,0)" }, { boxShadow: "0 0 0 3px rgba(255,91,31,.9)" }, { boxShadow: "0 0 0 3px rgba(255,91,31,.9)" }, { boxShadow: "0 0 0 0 rgba(255,91,31,0)" }],
      { duration: 2600, easing: "ease-in-out" },
    );
  }

  return (
    <div className="sticky top-0 z-30 -mx-4 -mt-4 mb-2 bg-cream/95 pb-2 pl-4 pr-[60px] pt-4 backdrop-blur lg:pr-4">
      <div className="relative">
        <label className="flex items-center gap-2.5 rounded-2xl border-2 border-clic bg-card px-3.5 py-3 shadow-[0_10px_30px_-18px_var(--clic)]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="shrink-0 text-clic" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input ref={input} type="search" enterKeyHint="search" value={q} autoComplete="off"
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
            onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) go(hits[0].el); if (e.key === "Escape") setQ(""); }}
            placeholder="Rechercher une option…" aria-label="Rechercher une option"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
          {q && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setQ("")} aria-label="Effacer"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs text-muted">✕</button>
          )}
        </label>

        {focus && (
          <div onMouseDown={(e) => e.preventDefault()}
            className="absolute inset-x-0 top-full mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-line bg-card p-2 shadow-2xl shadow-black/60">
            {!q.trim() ? (
              <div className="p-2">
                <p className="mb-2 text-xs text-muted">Écrivez ce que vous cherchez, par exemple :</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK.map((s) => (
                    <button key={s} type="button" onClick={() => setQ(s)}
                      className="rounded-full border border-line px-3 py-1.5 text-xs text-ink hover:border-clic">{s}</button>
                  ))}
                </div>
              </div>
            ) : hits.length ? (
              hits.map((h, i) => (
                <button key={i} type="button" onClick={() => go(h.el)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium text-ink">{h.title}</span>
                    {h.text && <span className="block truncate text-xs text-muted">{h.text}</span>}
                  </span>
                  <span className="shrink-0 text-clic" aria-hidden>→</span>
                </button>
              ))
            ) : (
              <p className="p-3 text-sm leading-relaxed text-muted">
                Aucune option trouvée pour « {q.trim()} ». Essayez un autre mot, ou demandez-le simplement dans l&apos;onglet « Écrire à l&apos;IA ».
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
