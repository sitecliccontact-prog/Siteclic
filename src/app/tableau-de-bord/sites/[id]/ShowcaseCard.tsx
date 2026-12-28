"use client";

import { useState } from "react";
import { friendlyError } from "@/lib/errors";
import { uploadPhoto } from "@/lib/site/photos";
import type { SiteContent } from "@/lib/site/schema";
import { SHOWCASE_DEFAULT_TITLE } from "@/components/site/Showcase";

/* Option « Vitrine » : réalisations (paysagiste, artisan, architecte…) ou biens (agence immobilière).
   Tout se remplit à la main : aucun coût IA. */

type Save = (body: object, ok: string) => Promise<void>;
type P = { id: string; content: SiteContent; busy: boolean; save: Save; onSaved: (c: SiteContent) => void };
type Data = NonNullable<SiteContent["showcase"]>;
type Kind = Data["kind"];
type Item = Data["items"][number];
type Stat = Data["stats"][number];

const input = "w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60";
const primary = "w-full rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40";
const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-xs transition ${on ? "bg-clic text-onclic" : "border border-line text-muted hover:text-ink"}`;
const MAX_PHOTOS = 8;

const WORDS: Record<Kind, { one: string; add: string; cats: string[]; tags: string[]; stats: Stat[]; title: string; place: string; price: string; area: string; detail: string; text: string }> = {
  realisations: {
    one: "réalisation", add: "+ Ajouter une réalisation",
    cats: ["Création", "Aménagement", "Entretien", "Rénovation", "Terrasse", "Piscine"],
    tags: ["Nouveau", "Coup de cœur", "Primé"],
    stats: [{ value: "15 ans", label: "d'expérience" }, { value: "320", label: "projets livrés" }, { value: "4,9/5", label: "note de nos clients" }],
    title: "Titre (ex. Jardin méditerranéen)", place: "Lieu (ex. Bandol)", price: "Budget (facultatif, ex. dès 12 000 €)",
    area: "Surface (ex. 850 m²)", detail: "Détail (ex. 6 semaines de chantier)", text: "Quelques mots sur le projet : la demande, ce que vous avez fait, le résultat.",
  },
  biens: {
    one: "bien", add: "+ Ajouter un bien",
    cats: ["Maison", "Villa", "Appartement", "Terrain", "Location", "Commerce"],
    tags: ["Exclusivité", "Nouveau", "Sous compromis", "Vendu", "Loué"],
    stats: [{ value: "20 ans", label: "dans la région" }, { value: "450", label: "biens vendus" }, { value: "45 jours", label: "délai moyen de vente" }],
    title: "Titre (ex. Villa contemporaine vue mer)", place: "Ville ou quartier (ex. Sanary-sur-Mer)", price: "Prix (ex. 1 250 000 €)",
    area: "Surface (ex. 185 m²)", detail: "Pièces (ex. 5 pièces · 4 chambres · piscine)", text: "Description : les points forts, l'exposition, le quartier, les frais d'agence…",
  },
};

const blank = (): Item => ({ title: "", cat: "", place: "", photos: [], price: "", area: "", detail: "", text: "", tag: "" });

export function ShowcaseCard({ id, content, busy, save }: P) {
  const cur = content.showcase;
  const [on, setOn] = useState(cur?.enabled ?? false);
  const [kind, setKind] = useState<Kind>(cur?.kind ?? "realisations");
  const [title, setTitle] = useState(cur?.title ?? "");
  const [intro, setIntro] = useState(cur?.intro ?? "");
  const [stats, setStats] = useState<Stat[]>(cur?.stats ?? []);
  const [items, setItems] = useState<Item[]>(cur?.items.length ? cur.items : [blank()]);
  const [openK, setOpenK] = useState<number | null>(cur?.items.length ? null : 0);
  const [up, setUp] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const W = WORDS[kind];
  const set = (k: number, v: Partial<Item>) => setItems((l) => l.map((m, i) => (i === k ? { ...m, ...v } : m)));

  async function addPhotos(k: number, files: FileList | null) {
    if (!files?.length) return;
    setUp(k); setErr("");
    try {
      const room = MAX_PHOTOS - items[k].photos.length;
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, room)) urls.push(await uploadPhoto(f, id));
      setItems((l) => l.map((m, i) => (i === k ? { ...m, photos: [...m.photos, ...urls].slice(0, MAX_PHOTOS) } : m)));
    } catch (e) { setErr(friendlyError(e, "Envoi impossible.")); } finally { setUp(null); }
  }
  const move = (k: number, d: number) => setItems((l) => {
    const j = k + d;
    if (j < 0 || j >= l.length) return l;
    const n = [...l]; [n[k], n[j]] = [n[j], n[k]]; return n;
  });

  const ready = items.filter((it) => it.title.trim() && it.photos.length);
  const missing = items.some((it) => (it.title.trim() || it.photos.length) && !(it.title.trim() && it.photos.length));
  const body = (): Data => ({
    enabled: on, kind, title: title.trim(), intro: intro.trim(),
    stats: stats.filter((s) => s.value.trim()).map((s) => ({ value: s.value.trim(), label: s.label.trim() })),
    items: ready.map((it) => ({ ...it, title: it.title.trim(), cat: it.cat.trim(), place: it.place.trim(), price: it.price.trim(), area: it.area.trim(), detail: it.detail.trim(), text: it.text.trim(), tag: it.tag.trim() })),
  });

  return (
    <div className={`rounded-2xl border bg-card p-4 ${on ? "border-clic/50" : "border-line"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">Vitrine : réalisations ou biens<span className="ml-2 rounded-full bg-clic/15 px-2 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wider text-clic">Nouveau</span></p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Pour les paysagistes, artisans, architectes et agences immobilières : vos chantiers ou vos biens en grandes photos qui défilent,
            triés par catégorie, avec vos chiffres clés. Un toucher ouvre la fiche complète.
          </p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label="Vitrine" disabled={busy} onClick={() => setOn(!on)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-white/15"}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
        </button>
      </div>

      {on && (
        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-1.5 text-xs text-muted">Je montre :</p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setKind("realisations")} className={chip(kind === "realisations")}>🌿 Mes réalisations</button>
              <button type="button" onClick={() => setKind("biens")} className={chip(kind === "biens")}>🏡 Mes biens à vendre ou à louer</button>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs text-muted">Grand titre (le dernier mot s&apos;écrit en italique)</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={SHOWCASE_DEFAULT_TITLE[kind].replace(/\*/g, "")} className={input} />
          </label>
          <textarea value={intro} onChange={(e) => setIntro(e.target.value)} maxLength={240} rows={2} className={input}
            placeholder={kind === "biens" ? "Petite phrase (ex. Maisons, villas et appartements entre Bandol et Sanary, choisis un par un.)" : "Petite phrase (ex. Jardins, terrasses et piscines dessinés et entretenus dans le Var depuis 2010.)"} />

          <div>
            <p className="mb-1.5 text-xs text-muted">Vos chiffres clés (facultatif, 4 maximum)</p>
            <div className="space-y-2">
              {stats.map((s, k) => (
                <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-2">
                  <input value={s.value} onChange={(e) => setStats((l) => l.map((m, i) => (i === k ? { ...m, value: e.target.value } : m)))} maxLength={12} placeholder="15 ans" className={input} />
                  <input value={s.label} onChange={(e) => setStats((l) => l.map((m, i) => (i === k ? { ...m, label: e.target.value } : m)))} maxLength={40} placeholder="d'expérience" className={input} />
                  <button type="button" aria-label="Retirer" onClick={() => setStats((l) => l.filter((_, i) => i !== k))} className="px-2 text-muted">✕</button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {stats.length < 4 && <button type="button" onClick={() => setStats([...stats, { value: "", label: "" }])} className="text-sm text-clic">+ Ajouter un chiffre</button>}
              {stats.length === 0 && <button type="button" onClick={() => setStats(W.stats)} className="text-sm text-muted underline">Mettre des exemples à modifier</button>}
            </div>
          </div>

          <div className="space-y-2">
            {items.map((it, k) => {
              const open = openK === k;
              return (
                <div key={k} className={`rounded-xl border ${open ? "border-ink/30" : "border-line"}`}>
                  <button type="button" onClick={() => setOpenK(open ? null : k)} className="flex w-full items-center gap-3 p-2 text-left">
                    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-cream text-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {it.photos[0] ? <img src={it.photos[0]} alt="" className="h-full w-full object-cover" /> : "📷"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{it.title || `Nouvelle ${W.one === "bien" ? "fiche" : "réalisation"}`}</span>
                      <span className="block truncate text-xs text-muted">{[it.cat, it.place, it.price].filter(Boolean).join(" · ") || `${it.photos.length} photo${it.photos.length > 1 ? "s" : ""}`}</span>
                    </span>
                    <span className="text-muted">{open ? "▴" : "▾"}</span>
                  </button>
                  {open && (
                    <div className="space-y-2 border-t border-line p-2">
                      <div className="grid grid-cols-4 gap-1.5">
                        {it.photos.map((src, j) => (
                          <div key={src + j} className="relative aspect-square overflow-hidden rounded-lg">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={src} alt="" className="h-full w-full object-cover" />
                            {j === 0 ? <span className="absolute bottom-1 left-1 rounded bg-black/65 px-1 text-[9px] uppercase text-white">Couverture</span>
                              : <button type="button" onClick={() => set(k, { photos: [src, ...it.photos.filter((_, x) => x !== j)] })} className="absolute bottom-1 left-1 rounded bg-black/65 px-1 text-[9px] text-white">★ 1re</button>}
                            <button type="button" aria-label="Retirer la photo" onClick={() => set(k, { photos: it.photos.filter((_, x) => x !== j) })} className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/65 text-[10px] text-white">✕</button>
                          </div>
                        ))}
                        {it.photos.length < MAX_PHOTOS && (
                          <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border border-dashed border-line bg-cream text-center text-[11px] text-muted">
                            {up === k ? "Envoi…" : <span>📷<br />Photos</span>}
                            <input type="file" accept="image/*" multiple hidden onChange={(e) => { void addPhotos(k, e.target.files); e.target.value = ""; }} />
                          </label>
                        )}
                      </div>
                      <input value={it.title} onChange={(e) => set(k, { title: e.target.value })} maxLength={70} placeholder={W.title} className={input} />
                      <div>
                        <input value={it.cat} onChange={(e) => set(k, { cat: e.target.value })} maxLength={30} placeholder="Catégorie (sert aux filtres)" className={input} />
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {W.cats.map((c) => <button key={c} type="button" onClick={() => set(k, { cat: c })} className={chip(it.cat === c)}>{c}</button>)}
                        </div>
                      </div>
                      <input value={it.place} onChange={(e) => set(k, { place: e.target.value })} maxLength={60} placeholder={W.place} className={input} />
                      <div className="grid grid-cols-2 gap-2">
                        <input value={it.price} onChange={(e) => set(k, { price: e.target.value })} maxLength={24} placeholder={W.price} className={input} />
                        <input value={it.area} onChange={(e) => set(k, { area: e.target.value })} maxLength={24} placeholder={W.area} className={input} />
                      </div>
                      <input value={it.detail} onChange={(e) => set(k, { detail: e.target.value })} maxLength={80} placeholder={W.detail} className={input} />
                      <textarea value={it.text} onChange={(e) => set(k, { text: e.target.value })} maxLength={600} rows={3} placeholder={W.text} className={input} />
                      <div>
                        <p className="mb-1 text-xs text-muted">Petite étiquette sur la photo (facultatif)</p>
                        <div className="flex flex-wrap gap-1">
                          <button type="button" onClick={() => set(k, { tag: "" })} className={chip(!it.tag)}>Aucune</button>
                          {W.tags.map((t) => <button key={t} type="button" onClick={() => set(k, { tag: t })} className={chip(it.tag === t)}>{t}</button>)}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1 text-xs">
                        <span className="flex gap-3 text-muted">
                          <button type="button" disabled={k === 0} onClick={() => { move(k, -1); setOpenK(k - 1); }} className="disabled:opacity-30">↑ Monter</button>
                          <button type="button" disabled={k === items.length - 1} onClick={() => { move(k, 1); setOpenK(k + 1); }} className="disabled:opacity-30">↓ Descendre</button>
                        </span>
                        <button type="button" onClick={() => { setItems((l) => l.filter((_, i) => i !== k)); setOpenK(null); }} className="text-red-300">Supprimer</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {items.length < 24 && <button type="button" onClick={() => { setItems([...items, blank()]); setOpenK(items.length); }} className="text-sm text-clic">{W.add}</button>}
          </div>
          {missing && <p className="text-xs text-amber-300">Chaque fiche a besoin d&apos;un titre et d&apos;au moins une photo pour apparaître.</p>}
        </div>
      )}
      {err && <p className="mt-2 text-xs text-red-300" role="alert">{err}</p>}
      {(on || cur?.enabled) && (
        <button type="button" disabled={busy || up !== null || (on && !ready.length)} className={`${primary} mt-3`}
          onClick={() => save({ showcase: body() }, on ? "Vitrine en ligne ✓" : "Vitrine retirée du site.")}>
          {on ? (ready.length ? `Enregistrer (${ready.length} ${W.one}${ready.length > 1 ? "s" : ""})` : "Ajoutez un titre et une photo") : "Retirer du site"}
        </button>
      )}
    </div>
  );
}
