"use client";

import { useState } from "react";
import { SiteRenderer } from "@/components/site/SiteRenderer";
import { THEMES } from "@/components/site/themes";
import { HOSTING, OFFERS } from "@/lib/pricing";
import { ColorStudio } from "@/app/tableau-de-bord/sites/[id]/ColorStudio";
import { FESTIVE, FESTIVE_INFO, type FestiveMode } from "@/lib/site/festive";
import type { SiteContent } from "@/lib/site/schema";
import { FESTIVE_EMOJI, THEME_LABELS } from "@/lib/site/theme-labels";

/* Aperçu partagé + bouton « Personnaliser » : le commerçant qui reçoit le lien peut, s'il le souhaite,
   essayer d'autres styles, couleurs, reliefs et décors de fêtes. Sans compte et sans IA : 0 € pour SiteClic. */

type Tab = "style" | "couleurs" | "decor";

export function SharedPreview({ token, initial }: { token: string; initial: SiteContent }) {
  const [saved, setSaved] = useState(initial);
  const [content, setContent] = useState(initial);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("style");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  // Jury-500 n°105 : « Je veux ce site ».
  const [want, setWant] = useState<"" | "form" | "sent">("");
  const [wName, setWName] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wErr, setWErr] = useState("");
  const [wBusy, setWBusy] = useState(false);
  async function sendWant() {
    setWBusy(true); setWErr("");
    const res = await fetch(`/api/voir/${token}/interet`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: wName, phone: wPhone }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setWBusy(false);
    if (res?.ok) setWant("sent"); else setWErr(data.error ?? "Pas de connexion, réessayez.");
  }

  const changed = content.theme !== saved.theme || JSON.stringify(content.look ?? null) !== JSON.stringify(saved.look ?? null) || (content.festive ?? "off") !== (saved.festive ?? "off");
  const edit = (patch: Partial<SiteContent>) => { setContent((c) => ({ ...c, ...patch })); setNote(""); };
  const festive: FestiveMode = content.festive ?? "off";

  async function save() {
    setBusy(true);
    setNote("");
    const look = content.look && content.look.relief !== "perso" ? { bg: content.look.bg, ink: content.look.ink, accent: content.look.accent, accent2: content.look.accent2, relief: content.look.relief } : null;
    const res = await fetch(`/api/voir/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ theme: content.theme, look, festive }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (res?.ok) { setSaved(content); setNote("C'est enregistré ✓"); }
    else setNote(data.error ?? "Pas de connexion, réessayez.");
  }

  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-xs transition ${on ? "bg-clic text-onclic" : "border border-line text-muted hover:text-ink"}`;

  return (
    <>
      <div className="relative">
        <SiteRenderer content={content} />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
          <div className="absolute -inset-[50%] flex rotate-[-24deg] flex-wrap content-start gap-x-24 gap-y-28 opacity-[0.07]">
            {Array.from({ length: 400 }).map((_, i) => (
              <span key={i} className="whitespace-nowrap text-2xl font-black uppercase tracking-[0.2em] text-[#808080]">
                Aperçu SiteClic
              </span>
            ))}
          </div>
        </div>
      </div>

      {!open && !want && (
        <button type="button" onClick={() => setWant("form")}
          className="fixed bottom-24 left-4 z-[60] flex items-center gap-2 rounded-full bg-[#ff5b1f] px-5 py-3 text-sm font-semibold text-onclic shadow-[0_12px_40px_-10px_rgba(255,91,31,.7)]">
          Je veux ce site →
        </button>
      )}
      {want && (
        <div role="dialog" aria-modal="true" aria-label="Je veux ce site"
          className="fixed inset-x-0 bottom-0 z-[70] rounded-t-3xl border-t border-white/10 bg-[#0b0b0d] p-6 text-[#f5f4f0] shadow-[0_-20px_60px_-20px_rgba(0,0,0,.7)] sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[400px] sm:rounded-3xl sm:border">
          <button type="button" onClick={() => setWant("")} aria-label="Fermer" className="absolute right-4 top-4 h-9 w-9 rounded-full border border-white/15 text-lg">×</button>
          {want === "sent" ? (
            <>
              <p className="text-2xl font-semibold tracking-tight">C&apos;est noté !</p>
              <p className="mt-2 text-sm text-[#c9c8c3]">On vous rappelle très vite pour mettre votre site en ligne. Rien à payer tant que vous n&apos;avez pas dit oui.</p>
            </>
          ) : (
            <>
              <p className="text-2xl font-semibold tracking-tight">Ce site vous plaît ?</p>
              <p className="mt-2 text-sm text-[#c9c8c3]">Laissez votre numéro : on vous rappelle pour le mettre en ligne à votre nom. {OFFERS[0].price} pour le site, puis {HOSTING.month} par mois.</p>
              <input value={wName} onChange={(e) => setWName(e.target.value)} maxLength={60} placeholder="Votre prénom" autoComplete="given-name"
                className="mt-4 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-[#f5f4f0] placeholder:text-[#77767a]" />
              <input value={wPhone} onChange={(e) => setWPhone(e.target.value)} inputMode="tel" placeholder="Votre téléphone" autoComplete="tel"
                className="mt-2 w-full rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-[#f5f4f0] placeholder:text-[#77767a]" />
              {wErr && <p className="mt-2 text-sm text-red-400">{wErr}</p>}
              <button type="button" disabled={wBusy || wPhone.replace(/\D/g, "").length < 9} onClick={sendWant}
                className="mt-4 w-full rounded-full bg-[#ff5b1f] px-5 py-3.5 font-semibold text-onclic disabled:opacity-50">{wBusy ? "Envoi…" : "Rappelez-moi"}</button>
            </>
          )}
        </div>
      )}

      {!open && (
        <button type="button" onClick={() => setOpen(true)}
          className="fixed bottom-24 right-4 z-[60] flex items-center gap-2 rounded-full bg-[#0b0b0d] px-5 py-3 text-sm font-semibold text-[#f5f4f0] shadow-[0_12px_40px_-10px_rgba(0,0,0,.6)] ring-1 ring-white/15">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#ff5b1f]" /> Personnaliser
        </button>
      )}

      {open && (
        <div role="dialog" aria-label="Personnaliser le site"
          className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[72dvh] flex-col rounded-t-3xl border-t border-white/10 bg-[#0b0b0d] text-ink shadow-[0_-20px_60px_-20px_rgba(0,0,0,.7)] sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[400px] sm:rounded-3xl sm:border">
          <div className="flex items-start justify-between gap-3 px-5 pt-4">
            <div>
              <p className="text-base font-semibold">Personnaliser</p>
              <p className="text-xs text-muted">Essayez, ça ne change rien tant que vous n&apos;enregistrez pas.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="rounded-full border border-line px-3 py-1 text-sm text-muted">✕</button>
          </div>
          <div className="mt-3 flex gap-1.5 px-5">
            {([["style", "Style"], ["couleurs", "Couleurs et relief"], ["decor", "Décor de fêtes"]] as [Tab, string][]).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setTab(id)} className={chip(tab === id)}>{label}</button>
            ))}
          </div>

          <div className="mt-3 flex-1 overflow-y-auto px-5 pb-3">
            {tab === "style" && (
              <div className="grid grid-cols-4 gap-2">
                {THEME_LABELS.map((t) => (
                  <button key={t.id} type="button" onClick={() => edit({ theme: t.id })} aria-pressed={content.theme === t.id}
                    className={`rounded-xl border p-1.5 text-[11px] ${content.theme === t.id ? "border-clic" : "border-line"}`}>
                    <span className="mb-1 flex h-8 overflow-hidden rounded-lg">
                      <span className="flex-1" style={{ background: t.colors[0] }} />
                      <span className="w-1/3" style={{ background: t.colors[1] }} />
                    </span>
                    {t.label}
                  </button>
                ))}
              </div>
            )}
            {tab === "couleurs" && (
              <ColorStudio base={THEMES[content.theme]?.colors ?? THEMES.bistrot.colors} look={content.look} onChange={(look) => edit({ look })} />
            )}
            {tab === "decor" && (
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => edit({ festive: "off" })} className={chip(festive === "off")}>Aucun décor</button>
                <button type="button" onClick={() => edit({ festive: "auto" })} className={chip(festive === "auto")}>✨ Automatique</button>
                {FESTIVE.map((f) => (
                  <button key={f} type="button" onClick={() => edit({ festive: f })} className={chip(festive === f)}>
                    {FESTIVE_EMOJI[f]} {FESTIVE_INFO[f].label}
                  </button>
                ))}
                <p className="mt-2 w-full text-[11px] leading-relaxed text-muted">Automatique : le site se décore tout seul à chaque fête (Noël, Pâques, Halloween…).</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-white/10 px-5 py-3">
            <button type="button" disabled={!changed || busy} onClick={() => { setContent(saved); setNote(""); }}
              className="rounded-full border border-line px-4 py-2.5 text-xs text-muted disabled:opacity-40">Annuler</button>
            <button type="button" disabled={!changed || busy} onClick={save}
              className="flex-1 rounded-full bg-clic py-2.5 text-sm font-semibold text-onclic disabled:opacity-40">
              {busy ? "Enregistrement…" : "Enregistrer mes choix"}
            </button>
          </div>
          {note && <p className="px-5 pb-3 text-center text-xs text-muted">{note}</p>}
        </div>
      )}
    </>
  );
}
