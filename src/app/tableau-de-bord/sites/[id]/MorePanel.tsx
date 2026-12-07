"use client";

import { friendlyError } from "@/lib/errors";
import { useEffect, useState } from "react";
import { uploadPhoto } from "@/lib/site/photos";
import { PRACTICAL, type SiteContent } from "@/lib/site/schema";
import { ShowcaseCard } from "./ShowcaseCard";

/* Offre du moment, notre équipe, avant/après, services et accès, avis laissés par les visiteurs. */

type Save = (body: object, ok: string) => Promise<void>;
type P = { id: string; content: SiteContent; busy: boolean; save: Save; onSaved: (c: SiteContent) => void };

const parisDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + offset * 86400000));
const input = "w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60";
const primary = "w-full rounded-full bg-clic py-2.5 text-sm font-medium text-white disabled:opacity-40";

export function MorePanel(p: P) {
  return (
    <>
      <PromoCard key={`promo-${JSON.stringify(p.content.promo ?? null)}`} {...p} />
      <VisitorReviewsCard {...p} />
      <TeamCard key={`team-${JSON.stringify(p.content.team ?? null)}`} {...p} />
      <ShowcaseCard key={`sc-${JSON.stringify(p.content.showcase ?? null)}`} {...p} />
      <BeforeAfterCard key={`ba-${JSON.stringify(p.content.beforeAfter ?? null)}`} {...p} />
      <PracticalCard key={`pr-${JSON.stringify(p.content.practical ?? null)}`} {...p} />
    </>
  );
}

function Card({ title, text, right, children, hot, badge }: { title: string; text?: string; right?: React.ReactNode; children?: React.ReactNode; hot?: boolean; badge?: string }) {
  return (
    <div className={`rounded-2xl border bg-card p-4 ${hot ? "border-clic/50" : "border-line"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}{badge && <span className="ml-2 rounded-full bg-clic/15 px-2 py-0.5 align-middle text-[10px] font-semibold uppercase tracking-wider text-clic">{badge}</span>}</p>
          {text && <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, label, disabled, onClick }: { on: boolean; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-white/15"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

function Live() {
  return <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />En ligne</span>;
}

/* ---------- Offre du moment ---------- */

const PROMO_IDEAS = [
  { title: "-10 % sur votre première visite", text: "Montrez ce code en caisse.", code: "BIENVENUE" },
  { title: "Le dessert offert ce week-end", text: "Pour tout menu commandé, sur place.", code: "" },
  { title: "2 achetés, le 3e offert", text: "Sur toute la boutique, jusqu'à dimanche.", code: "" },
  { title: "Happy hour de 17 h à 19 h", text: "Cocktails et planches à prix doux.", code: "" },
];

function PromoCard({ content, busy, save }: P) {
  const live = content.promo?.title && content.promo.until >= parisDay() ? content.promo : null;
  const [title, setTitle] = useState(live?.title ?? "");
  const [text, setText] = useState(live?.text ?? "");
  const [code, setCode] = useState(live?.code ?? "");
  const [until, setUntil] = useState(live?.until ?? parisDay(7));
  return (
    <Card hot={Boolean(live)} badge="Nouveau" title="Offre du moment"
      text="Une belle carte en haut de votre site, avec un compte à rebours qui donne envie de venir vite. Elle disparaît toute seule après la date."
      right={live ? <Live /> : undefined}>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PROMO_IDEAS.map((t) => (
          <button key={t.title} type="button" onClick={() => { setTitle(t.title); setText(t.text); setCode(t.code); }}
            className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:text-ink">{t.title}</button>
        ))}
      </div>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Titre de l'offre (ex. -10 % cette semaine)" className={`${input} mt-2`} />
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={240} placeholder="Une phrase de détail (facultatif)" className={`${input} mt-2`} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} maxLength={24}
          placeholder="Code promo (facultatif)" className={`${input} min-w-[200px] flex-1 font-mono tracking-wider`} />
        <label className="flex items-center gap-2 text-sm text-muted">Jusqu&apos;au
          <input type="date" value={until} min={parisDay()} onChange={(e) => setUntil(e.target.value)} className="rounded-xl border border-line bg-cream px-3 py-2 text-ink" />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !title.trim()} onClick={() => save({ promo: { title: title.trim(), text: text.trim(), code, until } }, "Offre en ligne ✓ Regardez dans « Voir ».")} className={primary}>
          {live ? "Mettre à jour l'offre" : "Afficher l'offre"}
        </button>
        {live && <button type="button" disabled={busy} onClick={() => save({ promo: null }, "Offre retirée.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Retirer</button>}
      </div>
    </Card>
  );
}

/* ---------- Avis laissés par les visiteurs ---------- */

type Inbox = { id: string; name: string; text: string; stars: number; created_at: string };

function VisitorReviewsCard({ id, content, busy, save, onSaved }: P) {
  const on = Boolean(content.askReviews);
  const [items, setItems] = useState<Inbox[] | null>(null);
  const [ready, setReady] = useState(true);
  const [work, setWork] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!on) return;
    fetch(`/api/sites/${id}/avis-recus`).then((r) => r.json()).then((d) => { setReady(d.ready !== false); setItems(d.items ?? []); }).catch(() => setItems([]));
  }, [id, on]);

  async function act(reviewId: string, action: "publier" | "refuser") {
    setWork(reviewId); setErr("");
    try {
      const res = await fetch(`/api/sites/${id}/avis-recus`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reviewId, action }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Action impossible.");
      setItems((l) => (l ?? []).filter((x) => x.id !== reviewId));
      if (d.content) onSaved(d.content);
    } catch (e) { setErr(friendlyError(e, "Action impossible.")); } finally { setWork(null); }
  }

  return (
    <Card hot={on} badge="Nouveau" title="Avis laissés sur votre site"
      text="Vos clients peuvent écrire un avis directement sur votre site. Vous le lisez ici et vous choisissez : il apparaît sur le site, ou il est effacé. Rien n'est publié sans vous."
      right={<Toggle on={on} label="Avis sur le site" disabled={busy} onClick={() => save({ askReviews: !on }, on ? "Formulaire d'avis retiré." : "Formulaire d'avis ajouté ✓")} />}>
      {on && !ready && <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Pas encore activé : ajoutez le code Supabase n°19 (avis-visiteurs).</p>}
      {on && ready && items && items.length === 0 && <p className="mt-3 text-sm text-muted">Aucun nouvel avis pour le moment.</p>}
      {on && items && items.length > 0 && (
        <ul className="mt-3 space-y-2">
          {items.map((r) => (
            <li key={r.id} className="rounded-xl border border-line bg-cream/40 p-3">
              <p className="text-sm"><span className="text-clic">{"★".repeat(r.stars)}</span><span className="text-white/20">{"★".repeat(5 - r.stars)}</span> <b className="ml-1">{r.name}</b></p>
              <p className="mt-1 text-sm leading-relaxed text-muted">« {r.text} »</p>
              <div className="mt-2 flex gap-2">
                <button type="button" disabled={work !== null} onClick={() => act(r.id, "publier")} className="rounded-full bg-clic px-4 py-1.5 text-xs font-medium text-white disabled:opacity-40">{work === r.id ? "…" : "Publier sur le site"}</button>
                <button type="button" disabled={work !== null} onClick={() => act(r.id, "refuser")} className="rounded-full border border-line px-4 py-1.5 text-xs text-muted disabled:opacity-40">Effacer</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="mt-2 text-xs text-red-300" role="alert">{err}</p>}
    </Card>
  );
}

/* ---------- Notre équipe ---------- */

type Member = { name: string; role: string; photo: string };

function TeamCard({ id, content, busy, save }: P) {
  const [on, setOn] = useState(content.team?.enabled ?? false);
  const [members, setMembers] = useState<Member[]>(content.team?.members.length ? content.team.members : [{ name: "", role: "", photo: "" }]);
  const [up, setUp] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const set = (k: number, v: Partial<Member>) => setMembers((l) => l.map((m, i) => (i === k ? { ...m, ...v } : m)));
  async function photo(k: number, f?: File) {
    if (!f) return;
    setUp(k); setErr("");
    try { set(k, { photo: await uploadPhoto(f, id) }); } catch (e) { setErr(friendlyError(e, "Envoi impossible.")); } finally { setUp(null); }
  }
  const ok = members.filter((m) => m.name.trim());
  return (
    <Card hot={on} badge="Nouveau" title="Notre équipe"
      text="Montrez les visages de la maison : une photo, un prénom, un rôle. Les clients adorent savoir qui les accueille."
      right={<Toggle on={on} label="Notre équipe" disabled={busy} onClick={() => setOn(!on)} />}>
      {on && (
        <div className="mt-3 space-y-2">
          {members.map((m, k) => (
            <div key={k} className="flex items-center gap-2">
              <label className="grid h-14 w-12 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-xl border border-line bg-cream text-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.photo ? <img src={m.photo} alt="" className="h-full w-full object-cover" /> : up === k ? "…" : "📷"}
                <input type="file" accept="image/*" hidden onChange={(e) => { void photo(k, e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <div className="grid flex-1 gap-1.5">
                <input value={m.name} onChange={(e) => set(k, { name: e.target.value })} maxLength={40} placeholder="Prénom" className={input} />
                <input value={m.role} onChange={(e) => set(k, { role: e.target.value })} maxLength={60} placeholder="Rôle (ex. Chef, Coiffeuse, Pâtissier)" className={input} />
              </div>
              <button type="button" aria-label="Retirer" onClick={() => setMembers((l) => l.filter((_, i) => i !== k))} className="px-2 text-muted">✕</button>
            </div>
          ))}
          {members.length < 12 && <button type="button" onClick={() => setMembers([...members, { name: "", role: "", photo: "" }])} className="text-sm text-clic">+ Ajouter une personne</button>}
        </div>
      )}
      {err && <p className="mt-2 text-xs text-red-300" role="alert">{err}</p>}
      {(on || content.team?.enabled) && (
        <button type="button" disabled={busy || up !== null || (on && !ok.length)} className={`${primary} mt-3`}
          onClick={() => save({ team: { enabled: on, members: ok.map((m) => ({ name: m.name.trim(), role: m.role.trim(), photo: m.photo })) } }, on ? "Équipe en ligne ✓" : "Équipe retirée du site.")}>
          {on ? "Enregistrer l'équipe" : "Retirer l'équipe du site"}
        </button>
      )}
    </Card>
  );
}

/* ---------- Avant / Après ---------- */

type Pair = { before: string; after: string; caption: string };

function BeforeAfterCard({ id, content, busy, save }: P) {
  const [on, setOn] = useState(content.beforeAfter?.enabled ?? false);
  const [items, setItems] = useState<Pair[]>(content.beforeAfter?.items.length ? content.beforeAfter.items : [{ before: "", after: "", caption: "" }]);
  const [up, setUp] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const set = (k: number, v: Partial<Pair>) => setItems((l) => l.map((m, i) => (i === k ? { ...m, ...v } : m)));
  async function photo(k: number, side: "before" | "after", f?: File) {
    if (!f) return;
    setUp(`${k}${side}`); setErr("");
    try { set(k, { [side]: await uploadPhoto(f, id) }); } catch (e) { setErr(friendlyError(e, "Envoi impossible.")); } finally { setUp(null); }
  }
  const ok = items.filter((b) => b.before && b.after);
  const slot = (k: number, side: "before" | "after", src: string) => (
    <label className="relative grid aspect-[4/5] cursor-pointer place-items-center overflow-hidden rounded-xl border border-line bg-cream text-xs text-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" /> : up === `${k}${side}` ? "Envoi…" : <span className="text-center">📷<br />{side === "before" ? "Photo avant" : "Photo après"}</span>}
      {src && <span className="absolute left-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] uppercase tracking-wider text-white">{side === "before" ? "Avant" : "Après"}</span>}
      <input type="file" accept="image/*" hidden onChange={(e) => { void photo(k, side, e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );
  return (
    <Card hot={on} badge="Nouveau" title="Avant / Après"
      text="Parfait pour les coiffeurs, instituts, artisans, rénovation : deux photos, et le visiteur fait glisser son doigt pour voir la différence."
      right={<Toggle on={on} label="Avant / Après" disabled={busy} onClick={() => setOn(!on)} />}>
      {on && (
        <div className="mt-3 space-y-3">
          {items.map((b, k) => (
            <div key={k} className="rounded-xl border border-line p-2">
              <div className="grid grid-cols-2 gap-2">{slot(k, "before", b.before)}{slot(k, "after", b.after)}</div>
              <div className="mt-2 flex items-center gap-2">
                <input value={b.caption} onChange={(e) => set(k, { caption: e.target.value })} maxLength={80} placeholder="Légende (ex. Balayage caramel)" className={input} />
                <button type="button" aria-label="Retirer" onClick={() => setItems((l) => l.filter((_, i) => i !== k))} className="px-2 text-muted">✕</button>
              </div>
            </div>
          ))}
          {items.length < 6 && <button type="button" onClick={() => setItems([...items, { before: "", after: "", caption: "" }])} className="text-sm text-clic">+ Ajouter une réalisation</button>}
        </div>
      )}
      {err && <p className="mt-2 text-xs text-red-300" role="alert">{err}</p>}
      {(on || content.beforeAfter?.enabled) && (
        <button type="button" disabled={busy || up !== null || (on && !ok.length)} className={`${primary} mt-3`}
          onClick={() => save({ beforeAfter: { enabled: on, items: ok.map((b) => ({ ...b, caption: b.caption.trim() })) } }, on ? "Avant / Après en ligne ✓" : "Avant / Après retiré du site.")}>
          {on ? (ok.length ? "Enregistrer" : "Ajoutez une photo avant et une photo après") : "Retirer du site"}
        </button>
      )}
    </Card>
  );
}

/* ---------- Services et accès ---------- */

function PracticalCard({ content, busy, save }: P) {
  const [items, setItems] = useState<string[]>(content.practical?.items ?? []);
  const [access, setAccess] = useState(content.practical?.access ?? "");
  const toggle = (it: string) => setItems((l) => (l.includes(it) ? l.filter((x) => x !== it) : [...l, it]));
  const live = Boolean(content.practical?.items.length || content.practical?.access.trim());
  return (
    <Card hot={live} badge="Nouveau" title="Services et accès"
      text="Terrasse, accès fauteuil, parking, tickets resto… Touchez ce que vous proposez : ça s'affiche dans « Infos pratiques », et Google aime ces détails."
      right={live ? <Live /> : undefined}>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRACTICAL.map((it) => {
          const on = items.includes(it);
          return (
            <button key={it} type="button" aria-pressed={on} onClick={() => toggle(it)}
              className={`rounded-full border px-3 py-1.5 text-xs transition ${on ? "border-clic bg-clic/15 text-ink" : "border-line text-muted hover:text-ink"}`}>
              {on ? "✓ " : ""}{it}
            </button>
          );
        })}
      </div>
      <textarea value={access} onChange={(e) => setAccess(e.target.value)} maxLength={300} rows={2}
        placeholder="Comment venir ? (ex. Parking du port à 2 minutes, bus ligne 8 arrêt Mairie)" className={`${input} mt-3`} />
      <button type="button" disabled={busy} className={`${primary} mt-2`}
        onClick={() => save({ practical: { items, access: access.trim() } }, "Services et accès enregistrés ✓")}>
        Enregistrer
      </button>
    </Card>
  );
}
