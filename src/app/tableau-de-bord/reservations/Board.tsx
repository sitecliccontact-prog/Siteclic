"use client";

import { euros } from "@/lib/site/pay-rule";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isRequest, noDay, noTime, resaNoun, resaWhat } from "@/lib/site/resa-words";
import { celebrate } from "@/components/Celebration";
import { useUndoable } from "@/lib/hooks/useUndoable";

export type Resa = {
  id: string; site_id: string; site: string; name: string; phone: string; day: string; time: string;
  people: number; message: string; status: "nouvelle" | "confirmee" | "refusee" | "attente"; kind?: string; service?: string; duration?: number; created_at: string; table_label?: string;
  pay_mode?: string; pay_amount?: number; pay_charged?: number; pay_refunded?: number; review?: string;
  email?: string; day_end?: string | null; photos?: string[];
  /** Le client vient de recevoir l'e-mail de confirmation (connu seulement juste après avoir répondu). */
  mailed?: boolean;
  /** La date, l'heure ou le nombre vient de changer / la réservation confirmée vient d'être annulée. */
  moved?: boolean;
  cancelled?: boolean;
};

/** Demandes des options du 04/12 : un petit badge pour les reconnaître. */
const KIND_LABEL: Record<string, string> = { gateau: "🎂 Gâteau", groupe: "👥 Groupe", sejour: "🛏 Séjour", devis: "🛠 Devis", abonnement: "🔁 Abonnement", entreprise: "🏢 Entreprise" };

const fmtDay = (d: string) =>
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
const tel = (p: string) => p.replace(/[^\d+]/g, "");
const parisDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + offset * 86400000));
const first = (n: string) => n.trim().split(" ")[0];
const smsLink = (phone: string, body: string) => `sms:${tel(phone)}?&body=${encodeURIComponent(body)}`;

export function Board({ initial, multiSite, sites = [] }: { initial: Resa[]; multiSite: boolean; sites?: { id: string; name: string }[] }) {
  const [list, setList] = useState(initial);
  const router = useRouter();
  // Jury 01/01 n°8 : le tableau se met à jour tout seul chaque minute (comme les commandes). On garde ce qu'on vient d'apprendre.
  useEffect(() => setList((old) => {
    const known = new Map(old.map((r) => [r.id, r]));
    return initial.map((r) => {
      const o = known.get(r.id);
      return o && o.status === r.status ? { ...r, mailed: o.mailed, moved: o.moved, cancelled: o.cancelled } : r;
    });
  }), [initial]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 60_000);
    return () => clearInterval(t);
  }, [router]);
  // Jury 01/01 n°6 : refus ou annulation sans e-mail parti → un SMS tout prêt.
  const [toTell, setToTell] = useState<Resa | null>(null);
  const [sureWait, setSureWait] = useState("");
  const add = (r: Resa) => setList((l) => [...l, r].sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time)));
  const [err, setErr] = useState("");
  const today = parisDay();
  const tomorrow = parisDay(1);

  async function setStatus(r: Resa, status: Resa["status"], note = "") {
    setErr("");
    const cancelled = status === "refusee" && r.status === "confirmee";
    setList((l) => l.map((x) => (x.id === r.id ? { ...x, status, cancelled } : x)));
    const res = await fetch(`/api/reservations/${r.id}`, { method: "PATCH", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, ...(note ? { note } : {}) }) }).catch(() => null);
    if (!res?.ok) {
      setErr("La modification n'est pas passée. Réessayez.");
      setList((l) => l.map((x) => (x.id === r.id ? r : x)));
      return;
    }
    if (status === "confirmee") celebrate("Réservation confirmée");
    const d = await res.json().catch(() => ({}));
    setList((l) => l.map((x) => (x.id === r.id ? { ...x, mailed: Boolean(d.mailed) } : x)));
    if (status === "refusee" && !d.mailed && tel(r.phone)) setToTell({ ...r, status, cancelled });
    if (d.refunded) refunded(r, d.refunded);
    if (d.refundFailed) setErr("La réservation est annulée, mais le remboursement n'est pas passé. Touchez « Rembourser » (dans « Passées et refusées »).");
  }
  const refunded = (r: Resa, cents: number) => setList((l) => l.map((x) => (x.id === r.id ? { ...x, status: "refusee", pay_refunded: cents } : x)));
  // Jury-500 n°176 : changer le jour, l'heure ou le nombre de personnes (le client a rappelé).
  async function change(r: Resa, next: { day: string; time: string; people: number }) {
    setErr("");
    const res = await fetch(`/api/reservations/${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) }).catch(() => null);
    if (!res?.ok) { setErr("La modification n'est pas passée. Réessayez."); return false; }
    const d = await res.json().catch(() => ({}));
    setList((l) => l.map((x) => (x.id === r.id ? { ...x, ...next, mailed: Boolean(d.mailed), moved: x.status === "confirmee" } : x)).sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time)));
    return true;
  }
  async function remove(r: Resa) {
    setList((l) => l.filter((x) => x.id !== r.id));
    const res = await fetch(`/api/reservations/${r.id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) { setErr((await res?.json().catch(() => null))?.error || "Suppression impossible."); setList((l) => [...l, r]); }
  }

  // Jury-500 n°184 : chercher un nom (ou un numéro).
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const shown = needle ? list.filter((r) => r.name.toLowerCase().includes(needle) || r.phone.replace(/\D/g, "").includes(needle.replace(/\D/g, "") || "§")) : list;
  // Jury 01/01 n°1 : une demande (devis, gâteau…) sans réponse reste « À traiter », même quand sa date est passée.
  const open = (r: Resa) => (r.status === "nouvelle" && isRequest(r.kind)) || noDay(r);
  const upcoming = shown.filter((r) => (r.day >= today || open(r)) && r.status !== "refusee");
  const todo = upcoming.filter((r) => r.status === "nouvelle");
  const confirmed = upcoming.filter((r) => r.status === "confirmee");
  const past = shown.filter((r) => (r.day < today && !open(r)) || r.status === "refusee").reverse();
  const reminders = confirmed.filter((r) => r.day === tomorrow);
  const waiting = list.filter((r) => r.status === "attente" && r.day >= today);

  // Jury 29/12 n°30 : les tables de ce midi et de ce soir, d'un coup d'œil.
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Europe/Paris" }).format(new Date()));
  const tables = list.filter((r) => r.day === today && (r.kind ?? "table") === "table");
  // Jury 01/01 n°10 : « couverts » seulement quand il y a des tables ; un coiffeur voit ses rendez-vous du jour.
  const hasTables = list.some((r) => (r.kind ?? "table") === "table");
  const onlyAppts = list.length > 0 && list.every((r) => r.kind === "rdv");
  const confirmedToday = confirmed.filter((r) => r.day === today);
  const covers = confirmedToday.reduce((s, r) => s + r.people, 0);
  const services = [
    { label: "Ce midi", rows: hour < 16 ? tables.filter((r) => r.time < "16:00") : [] },
    { label: "Ce soir", rows: tables.filter((r) => r.time >= "16:00") },
  ].map(({ label, rows }) => {
    const ok = rows.filter((r) => r.status === "confirmee");
    return { label, tables: ok.length, people: ok.reduce((s, r) => s + r.people, 0), todo: rows.filter((r) => r.status === "nouvelle").length };
  }).filter((s) => s.tables > 0 || s.todo > 0);

  return (
    <div className="mt-8 space-y-10">
      {services.length > 0 && (
        <div className="space-y-1.5 rounded-2xl border border-line bg-card p-4">
          {services.map((s) => (
            <p key={s.label} className="text-lg">
              <span className="font-display font-semibold">{s.label} :</span>{" "}
              {s.tables > 0 ? `${s.tables} table${s.tables > 1 ? "s" : ""}, ${s.people} personne${s.people > 1 ? "s" : ""}` : "aucune table confirmée"}
              {s.todo > 0 && <span className="whitespace-nowrap text-sm text-clic"> · {s.todo} à confirmer</span>}
            </p>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 gap-3">
        <Stat n={todo.length} label="à traiter" hot />
        <Stat n={confirmed.length} label={`confirmé${onlyAppts ? "" : "e"}${confirmed.length > 1 ? "s" : ""}`} />
        {hasTables ? <Stat n={covers} label={`couvert${covers > 1 ? "s" : ""} ce jour`} /> : <Stat n={confirmedToday.length} label="aujourd'hui" />}
      </div>
      {err && <p className="text-sm text-red-400">{err}</p>}
      {toTell && (
        <div role="status" className="sticky top-3 z-10 rounded-2xl border border-line bg-card p-4 text-sm shadow-lg">
          <p>{first(toTell.name)} n&apos;a pas reçu d&apos;e-mail. Prévenez ce client :</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={smsLink(toTell.phone, refusalText(toTell))} onClick={() => setToTell(null)} className="rounded-full bg-emerald-500/90 px-4 py-2 font-medium text-onclic">Prévenir par SMS</a>
            <button type="button" onClick={() => setToTell(null)} className="rounded-full border border-line px-4 py-2">Plus tard</button>
          </div>
        </div>
      )}
      {sites.length > 0 && <AddBooking sites={sites} onAdded={add} />}
      {list.length > 3 && (
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Chercher un nom ou un numéro"
          className="w-full rounded-2xl border border-line bg-card px-4 py-3 text-[15px] outline-none focus:border-ink/50" />
      )}
      {reminders.length > 0 && (
        <div className="rounded-2xl border border-clic/40 bg-clic/5 p-4">
          <p className="font-medium">🔔 Rappels pour demain ({reminders.length})</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Un petit SMS la veille, et presque plus aucune table vide. Touchez chaque nom : le message est déjà écrit.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {reminders.map((r) => (
              <a key={r.id} href={smsLink(r.phone, reminderText(r))} className="rounded-full bg-clic px-4 py-2 text-sm font-medium text-onclic">
                {noTime(r) ? KIND_LABEL[r.kind!].split(" ")[0] : r.time.replace(":", "h")} · {first(r.name)}
              </a>
            ))}
          </div>
        </div>
      )}
      {waiting.length > 0 && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/5 p-4">
          <p className="font-medium">⏳ Liste d&apos;attente ({waiting.length})</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">Une table se libère ? Touchez « Table libre » : le SMS est déjà écrit. Puis « Confirmer » si le client vient.</p>
          <ul className="mt-3 space-y-2">
            {waiting.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-card px-3 py-2.5 text-sm">
                <span className="font-medium">{first(r.name)}</span>
                <span className="text-muted">{r.people} pers. · {r.time.replace(":", "h")}{r.day !== today ? ` · ${fmtDay(r.day)}` : ""}</span>
                <span className="ml-auto flex gap-1.5">
                  <a href={smsLink(r.phone, `Bonjour ${first(r.name)}, bonne nouvelle : une table pour ${r.people} vient de se libérer${r.site ? ` chez ${r.site}` : ""} ! Elle vous attend à ${r.time.replace(":", "h")}. Répondez OUI pour la garder.`)}
                    className="rounded-full bg-clic px-3 py-1.5 font-medium text-onclic">Table libre</a>
                  <button onClick={() => setStatus(r, "confirmee")} className="rounded-full border border-line px-3 py-1.5">Confirmer</button>
                  {/* Jury 01/01 n°9 : « Retirer ? » avant d'effacer. */}
                  {sureWait === r.id ? (<>
                    <button onClick={() => { setSureWait(""); void remove(r); }} className="rounded-full bg-red-500/90 px-3 py-1.5 font-medium text-white">Oui, retirer</button>
                    <button onClick={() => setSureWait("")} className="px-2 py-1.5 text-muted">Non</button>
                  </>) : (
                    <button onClick={() => setSureWait(r.id)} className="grid h-8 w-8 place-items-center text-muted" aria-label={`Retirer ${first(r.name)} de la liste d'attente`}>✕</button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Group title="À traiter" empty="Aucune nouvelle demande. Elles arrivent ici dès qu'un client réserve." items={todo} multiSite={multiSite} onStatus={setStatus} onRemove={remove} onChange={change} />
      <Group title="Confirmées" empty="Aucune réservation confirmée à venir." items={confirmed} multiSite={multiSite} onStatus={setStatus} onRemove={remove} onChange={change} />
      {past.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer list-none text-xs font-medium uppercase tracking-[0.18em] text-muted">Passées et refusées ({past.length}) <span className="text-clic">+</span></summary>
          <div className="mt-4"><Group title="" empty="" items={past} multiSite={multiSite} onStatus={setStatus} onRemove={remove} onChange={change} faded /></div>
        </details>
      )}
    </div>
  );
}

function Stat({ n, label, hot }: { n: number; label: string; hot?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${hot && n ? "border-clic/50 bg-clic/10" : "border-line bg-card"}`}>
      <p className={`font-display text-3xl font-semibold ${hot && n ? "text-clic" : ""}`}>{n}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

type GroupProps = { title: string; empty: string; items: Resa[]; multiSite: boolean; faded?: boolean; onStatus: (r: Resa, s: Resa["status"], note?: string) => void; onRemove: (r: Resa) => void; onChange: (r: Resa, next: { day: string; time: string; people: number }) => Promise<boolean> };

function Group({ title, empty, items, multiSite, faded, onStatus, onRemove, onChange }: GroupProps) {
  const key = (r: Resa) => (noDay(r) ? "" : r.day);
  const days = [...new Set(items.map(key))].sort((a, b) => (a && b ? 0 : a ? 1 : -1));
  return (
    <div>
      {title && <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{title}</h2>}
      {!items.length && empty && <p className="mt-3 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">{empty}</p>}
      {days.map((d) => (
        <div key={d} className="mt-4">
          <p className="mb-2 font-display text-lg font-semibold first-letter:uppercase">{d ? fmtDay(d) : "Sans date précise"}</p>
          <ul className={`space-y-2 ${faded ? "opacity-60" : ""}`}>
            {items.filter((r) => key(r) === d).map((r) => <Card key={r.id} r={r} multiSite={multiSite} onStatus={onStatus} onRemove={onRemove} onChange={onChange} />)}
          </ul>
        </div>
      ))}
    </div>
  );
}

function reminderText(r: Resa) {
  if (r.kind === "session" || r.kind === "evenement") return `Bonjour ${first(r.name)}, petit rappel : ${r.service ? `« ${r.service} » ` : ""}demain à ${r.time.replace(":", "h")} pour ${r.people} ${r.people > 1 ? "personnes" : "personne"}${r.site ? ` chez ${r.site}` : ""}. Merci d'arriver 10 minutes avant. En cas d'empêchement, merci de nous prévenir. À demain !`;
  if (r.kind === "rdv") return `Bonjour ${first(r.name)}, petit rappel : votre rendez-vous${r.service ? ` (${r.service})` : ""} est demain à ${r.time.replace(":", "h")}${r.site ? ` chez ${r.site}` : ""}. En cas d'empêchement, merci de nous prévenir. À demain !`;
  if (isRequest(r.kind)) return `Bonjour ${first(r.name)}, petit rappel : ${resaWhat(r)}${r.site ? ` chez ${r.site}` : ""}, c'est demain. En cas d'empêchement, merci de nous prévenir. À demain !`;
  return `Bonjour ${first(r.name)}, petit rappel : nous vous attendons demain à ${r.time.replace(":", "h")} pour ${r.people} ${r.people > 1 ? "personnes" : "personne"}${r.site ? ` chez ${r.site}` : ""}. En cas d'empêchement, merci de nous prévenir. À demain !`;
}

function refusalText(r: Resa) {
  const { fem } = resaNoun(r.kind);
  return r.cancelled
    ? `Bonjour ${first(r.name)}, nous sommes désolés : ${resaWhat(r)}${r.site ? ` chez ${r.site}` : ""} est annulé${fem ? "e" : ""}. N'hésitez pas à nous appeler pour trouver un autre moment.`
    : `Bonjour ${first(r.name)}, nous sommes désolés : nous ne pouvons pas accepter ${resaWhat(r)}${r.site ? ` chez ${r.site}` : ""}. N'hésitez pas à nous appeler pour trouver une autre solution.`;
}

function reviewText(r: Resa) {
  return `Bonjour ${first(r.name)}, merci pour votre visite${r.site ? ` chez ${r.site}` : ""} ! Si vous avez passé un bon moment, un petit avis nous aiderait beaucoup : ${r.review} Merci et à bientôt !`;
}

function Card({ r, multiSite, onStatus, onRemove, onChange }: { r: Resa; multiSite: boolean; onStatus: GroupProps["onStatus"]; onRemove: GroupProps["onRemove"]; onChange: GroupProps["onChange"] }) {
  const today = parisDay();
  const [sure, setSure] = useState(false);
  // Jury-500 n°295 : petit mot facultatif au client en cas de refus.
  const [refusing, setRefusing] = useState(false);
  const [note, setNote] = useState("");
  const undo = useUndoable();
  const [editing, setEditing] = useState(false);
  const [ed, setEd] = useState({ day: r.day, time: r.time.slice(0, 5), people: r.people });
  const [saving, setSaving] = useState(false);
  const sms = `Bonjour ${first(r.name)}, ${resaWhat(r)}${r.site ? ` chez ${r.site}` : ""} est ${r.moved ? `bien modifié${resaNoun(r.kind).fem ? "e" : ""}` : `confirmé${resaNoun(r.kind).fem ? "e" : ""}`}. À bientôt !`;
  return (
    <li className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start gap-4">
        <div className="grid h-14 w-16 shrink-0 place-items-center rounded-xl bg-ink/5 text-center">
          <span className="font-display text-lg font-semibold leading-none">{noTime(r) ? KIND_LABEL[r.kind!].split(" ")[0] : r.time.replace(":", "h")}</span>
          <span className="text-[11px] text-muted">{r.kind === "rdv" ? "RDV" : r.kind && KIND_LABEL[r.kind] && r.kind !== "groupe" && r.kind !== "sejour" ? "Demande" : `${r.people} pers.`}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{r.name}{r.table_label && <span className="ml-2 rounded-full bg-clic/15 px-2 py-0.5 text-xs text-clic">{r.kind === "rdv" ? `Avec ${r.table_label}` : `Table ${r.table_label}`}</span>}</p>
          {r.kind === "rdv" && r.service && <p className="text-sm text-clic">✂ {r.service}{r.duration ? ` · ${r.duration} min` : ""}</p>}
          {(r.kind === "session" || r.kind === "evenement") && r.service && <p className="text-sm text-clic">{r.kind === "session" ? "◷" : "★"} {r.service}{r.kind === "session" && r.duration ? ` · ${r.duration} min` : ""}</p>}
          {r.kind && KIND_LABEL[r.kind] && (
            <p className="text-sm text-clic">{KIND_LABEL[r.kind]}{r.service ? ` · ${r.service}` : ""}{r.day_end ? ` · jusqu'au ${fmtDay(r.day_end)}` : ""}</p>
          )}
          {r.email && <a href={`mailto:${r.email}`} className="block text-xs text-muted underline-offset-4 hover:underline">{r.email}</a>}
          {r.kind === "devis" && <QuoteTools r={r} />}
          {r.kind === "entreprise" && <a href={`/tableau-de-bord/sites/${r.site_id}/facture?demande=${r.id}`} className="mt-2 inline-block rounded-full border border-line px-4 py-2 text-sm">🧾 Faire la facture</a>}
          <a href={`tel:${tel(r.phone)}`} className="text-sm text-muted underline-offset-4 hover:underline">{r.phone}</a>
          {r.pay_mode === "empreinte" && (
            <p className="mt-1 text-xs text-emerald-300">🔒 Garantie par carte{r.pay_charged ? ` · absence facturée ${euros(r.pay_charged)}` : ""}</p>
          )}
          {r.pay_mode === "acompte" && (r.pay_refunded
            ? <p className="mt-1 text-xs text-muted">↩ {euros(r.pay_refunded)} remboursés au client</p>
            : <p className="mt-1 text-xs text-emerald-300">✓ {euros(r.pay_amount ?? 0)} payés d&apos;avance{r.status === "refusee" ? " (gardés)" : ", à déduire de l'addition"}</p>)}
          {(r.message || (multiSite && r.site)) && (
            <p className="mt-1 text-sm text-ink/70">{[multiSite ? r.site : "", r.message].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        {r.status === "confirmee" && <span className="shrink-0 rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-300">Confirmée</span>}
        {r.status === "refusee" && <span className="shrink-0 rounded-full bg-ink/5 px-2.5 py-1 text-xs text-muted">{r.cancelled ? "Annulée" : "Refusée"}</span>}
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {undo.waiting && (
          <div className="flex w-full items-center justify-between gap-3 rounded-2xl bg-ink/5 px-4 py-2.5" role="status">
            <span>{r.status === "confirmee" ? "Annulée" : "Refusée"}. Envoi dans 5 secondes…</span>
            <button type="button" onClick={undo.cancel} className="rounded-full bg-ink px-4 py-2 font-medium text-cream">Annuler</button>
          </div>
        )}
        {r.status === "nouvelle" && !refusing && !undo.waiting && (
          <>
            <button onClick={() => onStatus(r, "confirmee")} className="rounded-full bg-clic px-4 py-2 font-medium text-onclic">Confirmer</button>
            <button onClick={() => setRefusing(true)} className="rounded-full border border-line px-4 py-2">Refuser</button>
          </>
        )}
        {(r.status === "nouvelle" || r.status === "confirmee") && refusing && (
          <div className="w-full space-y-2 rounded-2xl border border-line p-3">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2}
              aria-label="Petit mot pour le client"
              placeholder={r.email ? "Petit mot pour le client (facultatif). Ex. Complet, mais on a de la place jeudi !" : "Petit mot (facultatif, envoyé seulement si le client a laissé son e-mail)"}
              className="w-full rounded-xl border border-line bg-cream px-3 py-2 text-[15px] outline-none focus:border-ink/50" />
            {r.pay_mode === "acompte" && <p className="text-xs text-muted">Le client est remboursé tout seul : {euros(r.pay_amount ?? 0)}.</p>}
            <div className="flex gap-2">
              <button onClick={() => { setRefusing(false); undo.start(() => onStatus(r, "refusee", note.trim())); }} className="rounded-full bg-red-500/80 px-4 py-2 font-medium text-white">{r.status === "confirmee" ? "Oui, annuler" : "Refuser"}</button>
              <button onClick={() => setRefusing(false)} className="rounded-full border border-line px-4 py-2">Retour</button>
            </div>
          </div>
        )}
        {(r.status === "nouvelle" || r.status === "confirmee") && r.day >= today && !refusing && !undo.waiting && (editing ? (
          <div className="w-full space-y-2 rounded-2xl border border-line p-3">
            <div className="flex flex-wrap gap-2">
              <input type="date" value={ed.day} min={today} onChange={(e) => setEd({ ...ed, day: e.target.value })} className="rounded-xl border border-line bg-cream px-3 py-2" aria-label="Jour" />
              <input type="time" value={ed.time} step={900} onChange={(e) => setEd({ ...ed, time: e.target.value })} className="rounded-xl border border-line bg-cream px-3 py-2" aria-label="Heure" />
              {r.kind !== "rdv" && (
                <label className="flex items-center gap-2 text-muted">
                  <input type="number" min={1} max={500} value={ed.people} onChange={(e) => setEd({ ...ed, people: Math.max(1, Number(e.target.value) || 1) })} className="w-20 rounded-xl border border-line bg-cream px-3 py-2 text-ink" aria-label="Personnes" /> pers.
                </label>
              )}
            </div>
            {r.status === "confirmee" && r.email && <p className="text-xs text-muted">Le client reçoit un e-mail avec la nouvelle date.</p>}
            <div className="flex gap-2">
              <button disabled={saving} onClick={async () => { setSaving(true); if (await onChange(r, ed)) setEditing(false); setSaving(false); }}
                className="rounded-full bg-clic px-4 py-2 font-medium text-onclic disabled:opacity-50">{saving ? "Un instant…" : "Enregistrer"}</button>
              <button onClick={() => { setEditing(false); setEd({ day: r.day, time: r.time.slice(0, 5), people: r.people }); }} className="rounded-full border border-line px-4 py-2">Retour</button>
            </div>
          </div>
        ) : (
          <>
            <button onClick={() => setEditing(true)} className="rounded-full border border-line px-4 py-2">Modifier</button>
            {/* Jury 01/01 n°5 : annuler une réservation confirmée, en prévenant le client (payée d'avance : bouton « Annuler et rembourser »). */}
            {r.status === "confirmee" && (r.pay_mode !== "acompte" || Boolean(r.pay_refunded)) && (
              <button onClick={() => setRefusing(true)} className="rounded-full border border-line px-4 py-2">Annuler</button>
            )}
          </>
        ))}
        {r.status === "confirmee" && (r.day >= today || noDay(r)) && !refusing && !undo.waiting && (
          r.mailed ? <span className="px-1 py-2 text-emerald-300">{r.moved ? "✉️ Changement envoyé par e-mail" : "✉️ Client prévenu par e-mail"}</span>
            : <a href={smsLink(r.phone, sms)} className={r.email && r.mailed === undefined ? "rounded-full border border-line px-4 py-2" : "rounded-full bg-emerald-500/90 px-4 py-2 font-medium text-onclic"}>{r.email && r.mailed === undefined ? "Prévenir aussi par SMS" : r.moved ? "Prévenir du changement par SMS" : "Prévenir par SMS"}</a>
        )}
        {r.status === "confirmee" && r.day === parisDay(1) && (
          <a href={smsLink(r.phone, reminderText(r))} className="rounded-full border border-clic/60 px-4 py-2 text-clic">Rappel de demain</a>
        )}
        {r.status === "confirmee" && r.day < today && r.review && (
          <a href={smsLink(r.phone, reviewText(r))} className="rounded-full bg-clic px-4 py-2 font-medium text-onclic">★ Demander un avis</a>
        )}
        <a href={`tel:${tel(r.phone)}`} className="rounded-full border border-line px-4 py-2">Appeler</a>
        {r.pay_mode === "acompte" && !r.pay_refunded && ((r.status === "confirmee" && r.day >= today) || r.status === "refusee") && (
          <Refund r={r} onCancel={() => onStatus(r, "refusee")} />
        )}
        {r.pay_mode === "empreinte" && !r.pay_charged && r.status !== "refusee" && <NoShow r={r} />}
        {r.status !== "nouvelle" && (sure ? (
          <span className="ml-auto flex items-center gap-1">
            <button onClick={() => onRemove(r)} className="rounded-full bg-red-500/90 px-3 py-2 font-medium text-white">Oui, supprimer</button>
            <button onClick={() => setSure(false)} className="px-2 py-2 text-muted">Non</button>
          </span>
        ) : (
          <button onClick={() => setSure(true)} className="ml-auto px-2 py-2 text-muted hover:text-red-400">Supprimer</button>
        ))}
      </div>
    </li>
  );
}

/** Rendre l'argent payé d'avance : en annulant une réservation à venir, ou après coup (geste commercial). 2 étapes pour éviter une erreur. */
function Refund({ r, onCancel }: { r: Resa; onCancel: () => void }) {
  const [step, setStep] = useState<"idle" | "ask" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");
  const cancel = r.status === "confirmee";
  async function go() {
    if (cancel) return onCancel();
    setStep("busy");
    setMsg("");
    const res = await fetch(`/api/reservations/${r.id}/rembourser`, { method: "POST" }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok) { setStep("done"); setMsg(`${euros(d.refunded)} remboursés ✓`); }
    else { setStep("idle"); setMsg(d?.error || "Le remboursement n'est pas passé."); }
  }
  if (step === "done") return <span className="rounded-full bg-emerald-400/10 px-4 py-2 text-emerald-300">{msg}</span>;
  return (
    <>
      {step === "idle" && <button onClick={() => setStep("ask")} className="rounded-full border border-line px-4 py-2">{cancel ? "Annuler et rembourser" : "Rembourser"}</button>}
      {step !== "idle" && (
        <button onClick={go} disabled={step === "busy"} className="rounded-full bg-red-500 px-4 py-2 font-medium text-white disabled:opacity-60">
          {step === "busy" ? "Un instant…" : `Oui, rendre ${euros(r.pay_amount ?? 0)}`}
        </button>
      )}
      {step === "ask" && <button onClick={() => setStep("idle")} className="px-2 py-2 text-muted">Non</button>}
      {msg && <span className="w-full text-xs text-red-400">{msg}</span>}
    </>
  );
}

/** Le client n'est pas venu : prélever le montant prévu sur sa carte (2 étapes pour éviter une erreur). */
function NoShow({ r }: { r: Resa }) {
  const [step, setStep] = useState<"idle" | "ask" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");
  async function charge() {
    setStep("busy");
    setMsg("");
    const res = await fetch(`/api/reservations/${r.id}/absence`, { method: "POST" }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok) { setStep("done"); setMsg(`${euros(d.amount)} prélevés ✓`); celebrate("Absence facturée"); }
    else { setStep("idle"); setMsg(d?.error || "Le prélèvement n'a pas pu être fait."); }
  }
  if (step === "done") return <span className="rounded-full bg-emerald-400/10 px-4 py-2 text-emerald-300">{msg}</span>;
  return (
    <>
      {step === "idle" && <button onClick={() => setStep("ask")} className="rounded-full border border-red-400/50 px-4 py-2 text-red-300">Client absent ?</button>}
      {step !== "idle" && (
        <button onClick={charge} disabled={step === "busy"} className="rounded-full bg-red-500 px-4 py-2 font-medium text-white disabled:opacity-60">
          {step === "busy" ? "Prélèvement…" : "Oui, facturer l'absence"}
        </button>
      )}
      {step === "ask" && <button onClick={() => setStep("idle")} className="px-2 py-2 text-muted">Annuler</button>}
      {msg && <span className="w-full text-xs text-red-400">{msg}</span>}
    </>
  );
}

/** Devis : photos envoyées par le client (dossier privé) + brouillon de devis préparé par l'IA. */
function QuoteTools({ r }: { r: Resa }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [draft, setDraft] = useState<{ lines: { label: string; qty: string; price: string }[]; message: string } | null>(null);
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState("");
  async function photos() {
    const { createClient } = await import("@/lib/supabase/client");
    const db = createClient();
    const out = await Promise.all((r.photos ?? []).map(async (p) => (await db.storage.from("devis").createSignedUrl(p, 600)).data?.signedUrl ?? ""));
    setUrls(out.filter(Boolean));
  }
  async function ai() {
    setWorking(true);
    setMsg("");
    const res = await fetch(`/api/sites/${r.site_id}/devis-ia`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reservation: r.id }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.lines) setDraft(d); else setMsg(d?.error || "L'IA n'a pas pu préparer le devis.");
    setWorking(false);
  }
  const [copied, setCopied] = useState(false);
  async function copy() {
    setMsg("");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { setMsg("La copie n'a pas marché. Appuyez longuement sur le texte du devis pour le copier."); }
  }
  const text = draft ? `${draft.lines.map((l) => `- ${l.label} (${l.qty}) : ${l.price}`).join("\n")}\n\n${draft.message}` : "";
  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap gap-2">
        {(r.photos?.length ?? 0) > 0 && !urls.length && <button type="button" onClick={photos} className="rounded-full border border-line px-3 py-1.5 text-xs">📷 {r.photos!.length > 1 ? `Voir les ${r.photos!.length} photos` : "Voir la photo"}</button>}
        <button type="button" disabled={working} onClick={ai} className="rounded-full border border-clic/60 px-3 py-1.5 text-xs text-clic disabled:opacity-40">{working ? "L'IA prépare…" : "✨ Préparer le devis avec l'IA"}</button>
      </div>
      {urls.length > 0 && (
        <div className="flex gap-2 overflow-x-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {urls.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" className="h-24 w-24 rounded-lg object-cover" /></a>)}
        </div>
      )}
      {msg && <p className="text-xs text-red-400">{msg}</p>}
      {draft && (
        <div className="rounded-xl border border-line p-3 text-sm">
          <p className="whitespace-pre-line">{text}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={copy} className="rounded-full border border-line px-3 py-1.5 text-xs">{copied ? "Copié ✓" : "Copier"}</button>
            {r.email && <a href={`mailto:${r.email}?subject=${encodeURIComponent("Votre devis")}&body=${encodeURIComponent(text)}`} className="rounded-full bg-clic px-3 py-1.5 text-xs text-onclic">Envoyer par e-mail</a>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Jury-500 n°175 : ajouter à la main une réservation prise au téléphone ou au comptoir. */
function AddBooking({ sites, onAdded }: { sites: { id: string; name: string }[]; onAdded: (r: Resa) => void }) {
  const [open, setOpen] = useState(false);
  const [site, setSite] = useState(sites[0]?.id ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [day, setDay] = useState(parisDay());
  const [time, setTime] = useState("20:00");
  const [people, setPeople] = useState(2);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const field = "w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-ink";
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/reservations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site, name, phone, day, time, people, message }) }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res?.ok) return setErr(data.error ?? "Pas de connexion, réessayez.");
    if (data.resa) onAdded(data.resa as Resa);
    celebrate("Réservation ajoutée");
    setName(""); setPhone(""); setMessage(""); setOpen(false);
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-full rounded-2xl border border-dashed border-line px-4 py-3 text-sm font-medium text-muted hover:border-ink/50 hover:text-ink">
        + Ajouter une réservation (prise au téléphone)
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-center justify-between">
        <p className="font-medium">Nouvelle réservation</p>
        <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="h-8 w-8 rounded-full border border-line">×</button>
      </div>
      <p className="mt-1 text-xs text-muted">Elle est confirmée tout de suite et compte dans vos places par service.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {sites.length > 1 && (
          <select value={site} onChange={(e) => setSite(e.target.value)} className={`${field} sm:col-span-2`} aria-label="Site">
            {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Nom" className={field} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={30} placeholder="Téléphone (facultatif)" className={field} />
        <input type="date" value={day} min={parisDay()} onChange={(e) => setDay(e.target.value)} required className={field} aria-label="Jour" />
        <div className="flex gap-2">
          <input type="time" value={time} step={900} onChange={(e) => setTime(e.target.value)} required className={field} aria-label="Heure" />
          <input type="number" value={people} min={1} max={60} onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))} className={`${field} !w-24 shrink-0`} aria-label="Personnes" />
        </div>
        <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={300} placeholder="Note (facultatif) : anniversaire, terrasse…" className={`${field} sm:col-span-2`} />
      </div>
      {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
      <button type="submit" disabled={busy || !name.trim()} className="mt-3 w-full rounded-full bg-clic px-5 py-3 font-medium text-onclic disabled:opacity-50">{busy ? "Ajout…" : "Ajouter"}</button>
    </form>
  );
}
