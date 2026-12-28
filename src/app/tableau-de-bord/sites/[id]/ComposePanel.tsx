"use client";

import { useMemo, useState } from "react";
import { priceCents, type SiteContent } from "@/lib/site/schema";
import { KINDS, choiceTitle, composeChoicesFor, defaultCompose, euroText, itemOf, type ComposeChoice, type ComposeItem, type ComposeKind, type ComposeSettings } from "@/lib/site/compose";
import { ComposeArt } from "@/components/site/ComposeArt";

/* Option « Compose ton… » dans l'éditeur : proposée seulement quand elle a du sens pour le métier
   (burger, poké, plat pour un restaurant ; gâteau pour un pâtissier ; bouquet pour un fleuriste ; coupe pour un coiffeur). */

type Save = (body: object, ok: string) => Promise<void>;
const EMOJI: Record<ComposeChoice, string> = { pizza: "🍕", burger: "🍔", bowl: "🥗", plat: "🍽️", gateau: "🎂", bouquet: "💐", coupe: "✂️" };

export function ComposeCard({ id, content, busy, save, pizzaCard }: { id: string; content: SiteContent; busy: boolean; save: Save; pizzaCard: React.ReactNode }) {
  const choices = useMemo(() => {
    const out = composeChoicesFor(content);
    // Une option déjà allumée reste visible, même si le métier a changé.
    if (content.compose?.enabled && !out.some((o) => o.kind === content.compose!.kind)) out.unshift({ kind: content.compose.kind, variant: content.compose.variant });
    if (content.pizza?.enabled && !out.some((o) => o.kind === "pizza")) out.unshift({ kind: "pizza" });
    return out;
  }, [content]);
  const initial: ComposeChoice = content.compose?.enabled ? content.compose.kind : content.pizza?.enabled ? "pizza" : choices[0]?.kind ?? "pizza";
  const [pick, setPick] = useState<ComposeChoice>(initial);
  if (!choices.length) return null;
  const on = Boolean(content.compose?.enabled || content.pizza?.enabled);
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="font-medium">Compose ton… ✨ {on && <span className="ml-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] text-emerald-300">activé</span>}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Sur votre site, le client compose lui-même et voit le résultat se dessiner sous ses yeux, puis il commande{choices.some((c) => c.kind === "coupe") ? " ou demande son rendez-vous" : ""}. On vous propose seulement ce qui va avec votre métier.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {choices.map((c) => (
          <button key={c.kind} type="button" onClick={() => setPick(c.kind)}
            className={`rounded-full border px-3 py-1.5 text-sm ${pick === c.kind ? "border-clic bg-clic/15" : "border-line text-muted"}`}>
            {EMOJI[c.kind]} {choiceTitle(c.kind, c.variant)}
            {(c.kind === "pizza" ? content.pizza?.enabled : content.compose?.enabled && content.compose.kind === c.kind) && " ✓"}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {pick === "pizza" ? pizzaCard : (
          <KindEditor key={`${pick}-${JSON.stringify(content.compose ?? null)}`} id={id} kind={pick} variant={choices.find((c) => c.kind === pick)?.variant}
            content={content} busy={busy} save={save} />
        )}
      </div>
    </div>
  );
}

function KindEditor({ id, kind, variant, content, busy, save }: { id: string; kind: ComposeKind; variant?: string; content: SiteContent; busy: boolean; save: Save }) {
  const K = KINDS[kind];
  const saved = content.compose?.kind === kind ? content.compose : null;
  const [s, setS] = useState<ComposeSettings>(saved ?? { ...defaultCompose(kind, variant), enabled: false });
  const [ai, setAi] = useState<"" | "busy" | string>("");
  const on = Boolean(saved?.enabled);
  const other = content.compose?.enabled && content.compose.kind !== kind ? content.compose : null;
  const has = new Map(s.items.map((t) => [t.id, t]));
  const set = (patch: Partial<ComposeSettings>) => setS((x) => ({ ...x, ...patch }));
  const flip = (it: ComposeItem) => set({ items: has.has(it.id) ? s.items.filter((t) => t.id !== it.id) : [...s.items, { id: it.id, label: it.label, price: it.price ? euroText(it.price) : "" }] });
  const edit = (iid: string, patch: Partial<{ label: string; price: string }>) => set({ items: s.items.map((t) => (t.id === iid ? { ...t, ...patch } : t)) });
  const demo = useMemo(() => {
    const out: ComposeItem[] = [];
    for (const st of K.steps) {
      const of = s.items.map((t) => itemOf(kind, t.id)).filter((x): x is ComposeItem => Boolean(x && x.step === st.id));
      out.push(...of.slice(kind === "gateau" && st.id === "taille" ? 1 : 0, st.min > 0 ? (st.id === "fleurs" ? 3 : 1) : Math.min(3, st.max)));
    }
    return out;
  }, [K, kind, s.items]);
  const missing = K.steps.filter((st) => st.min > 0 && !s.items.some((t) => itemOf(kind, t.id)?.step === st.id));
  const title = choiceTitle(kind, s.variant);
  const input = "w-20 rounded-full border border-line bg-cream px-3 py-1.5 text-right text-sm outline-none focus:border-ink/60";

  async function prepare() {
    setAi("busy");
    const res = await fetch(`/api/sites/${id}/composer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.compose) { setS({ ...d.compose, enabled: s.enabled }); setAi("C'est prêt ✓ L'IA a repris votre carte. Relisez les noms et les prix, puis enregistrez."); }
    else setAi(d?.error || "L'IA n'a pas répondu. Réessayez.");
  }

  return (
    <div className="rounded-xl border border-line p-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">{EMOJI[kind]} {title}</p>
          <p className="mt-0.5 text-xs text-muted">
            {K.booking ? "Les demandes arrivent dans « Commandes », avec le jour et l'heure souhaités. Vous rappelez le client pour confirmer."
              : `Les commandes arrivent dans « Commandes »${K.date ? ", avec le jour de retrait" : ""}. Le paiement suit votre réglage « Commande à emporter ».`}
          </p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label={title} disabled={busy || (!on && missing.length > 0)}
          onClick={() => save({ compose: { ...s, enabled: !on } }, on ? `${title} retiré.` : `${title} activé ✓`)}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-white/15"}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
        </button>
      </div>
      {other && !on && <p className="mt-2 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">« {choiceTitle(other.kind, other.variant)} » est déjà allumé. Si vous allumez celui-ci, il le remplace.</p>}

      <div className="mt-3 space-y-4">
        <div className="mx-auto w-44"><ComposeArt kind={kind} picks={demo} brand={content.brand.name} rich={false} /></div>
        <button type="button" disabled={busy || ai === "busy"} onClick={prepare}
          className="w-full rounded-full border border-clic/60 bg-clic/10 py-2.5 text-sm font-medium disabled:opacity-40">
          {ai === "busy" ? "L'IA lit votre carte…" : "✨ Préparer avec l'IA, à partir de ma carte"}
        </button>
        {ai && ai !== "busy" && <p className="text-xs text-muted" role="status">{ai}</p>}
        {K.variants.length > 1 && (
          <div>
            <p className="text-sm">Le nom sur votre site</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {K.variants.map((v) => (
                <button key={v.id} type="button" onClick={() => set({ variant: v.id })}
                  className={`rounded-full border px-3 py-1.5 text-sm ${s.variant === v.id ? "border-clic bg-clic/15" : "border-line text-muted"}`}>{s.variant === v.id ? "✓ " : ""}{v.title}</button>
              ))}
            </div>
          </div>
        )}
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Prix de départ<br /><span className="text-xs text-muted">{K.base}</span></span>
          <input value={s.price} onChange={(e) => set({ price: e.target.value })} maxLength={20} className={input} />
        </label>
        {K.steps.map((st) => (
          <div key={st.id}>
            <p className="text-sm">{st.label} <span className="text-xs text-muted">({st.min > 0 ? "obligatoire, " : ""}{st.max > 1 ? `${st.max} au choix max.` : "1 au choix"})</span></p>
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
              {K.items.filter((i) => i.step === st.id).map((it) => {
                const cur = has.get(it.id);
                return (
                  <li key={it.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <button type="button" onClick={() => flip(it)} aria-label={`${cur ? "Retirer" : "Ajouter"} ${it.label}`}
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border text-[11px] ${cur ? "border-clic bg-clic text-onclic" : "border-line"}`}>{cur ? "✓" : ""}</button>
                    {cur ? <input aria-label={`Nom ${it.label}`} value={cur.label} maxLength={50} onChange={(e) => edit(it.id, { label: e.target.value })}
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1 py-1 text-sm outline-none focus:border-line" />
                      : <button type="button" onClick={() => flip(it)} className="flex-1 text-left text-sm text-muted">{it.label}</button>}
                    {cur && <input aria-label={`Prix ${it.label}`} value={cur.price} placeholder="compris" maxLength={20} className={input} onChange={(e) => edit(it.id, { price: e.target.value })} />}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {missing.length > 0 && <p className="rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Choisissez au moins un élément pour : {missing.map((m) => m.label.toLowerCase()).join(", ")}.</p>}
        {!priceCents(s.price) && <p className="rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Indiquez le prix de départ (ex. « {euroText(K.price)} »).</p>}
        <button type="button" disabled={busy || !priceCents(s.price) || missing.length > 0} onClick={() => save({ compose: { ...s, enabled: true } }, `${title} enregistré ✓`)}
          className="w-full rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40">{on ? "Enregistrer" : "Enregistrer et allumer"}</button>
      </div>
    </div>
  );
}
