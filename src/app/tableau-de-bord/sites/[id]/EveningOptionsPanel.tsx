"use client";

import { useEffect, useRef, useState } from "react";
import { friendlyError } from "@/lib/errors";
import { uploadPhoto } from "@/lib/site/photos";
import { createClient } from "@/lib/supabase/client";
import type { SiteContent } from "@/lib/site/schema";
import { Card, ghost, input, primary, TEAM, Toggle } from "./OptionsPanel";

/* Options du 04/12/2026 (soir), côté commerçant. Chaque carte s'enregistre tout de suite (sans « Publier »). */

type Save = (body: object, ok: string) => Promise<void>;
type P = { id: string; content: SiteContent; busy: boolean; save: Save; team: boolean; onSaved: (c: SiteContent) => void };

const Row = ({ children }: { children: React.ReactNode }) => <div className="mt-3 flex items-center justify-between gap-3">{children}</div>;
const Muted = ({ children }: { children: React.ReactNode }) => <p className="mt-2 text-[11px] leading-relaxed text-muted">{children}</p>;
const Ok = ({ children }: { children: React.ReactNode }) => <p className="mt-3 rounded-xl bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300">{children}</p>;
const Wait = ({ children }: { children: React.ReactNode }) => <p className="mt-3 rounded-xl bg-white/5 px-3 py-2 text-sm">{children}</p>;
const Err = ({ children }: { children: React.ReactNode }) => (children ? <p className="mt-2 text-xs text-red-400" role="alert">{children}</p> : null);
const parisDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

async function post(url: string, body: object) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await res?.json().catch(() => ({}));
  return { ok: Boolean(res?.ok), d: d ?? {} };
}

function useSlug(id: string) {
  const [slug, setSlug] = useState<string | null>(id.startsWith("exemple-") ? id : null);
  useEffect(() => {
    if (id.startsWith("exemple-")) return;
    createClient().from("sites").select("slug, status").eq("id", id).maybeSingle()
      .then(({ data }) => setSlug(data?.status === "en_ligne" ? data.slug : null));
  }, [id]);
  return slug;
}

type Service = { kind: string; data: Record<string, unknown>; status: string };
function useServices(id: string) {
  const [list, setList] = useState<Service[]>([]);
  useEffect(() => {
    fetch(`/api/sites/${id}/service`).then((r) => r.json()).then((d) => setList(d.requests ?? [])).catch(() => {});
  }, [id]);
  const get = (kind: string) => list.find((s) => s.kind === kind) ?? null;
  async function send(kind: string, data: object, stop = false) {
    const { ok, d } = await post(`/api/sites/${id}/service`, { kind, data, stop });
    if (ok && d.request) setList((l) => [...l.filter((s) => s.kind !== kind), d.request]);
    return ok ? "" : (d.error as string) || "Demande impossible.";
  }
  return { get, send };
}

function CopyBtn({ text, label = "Copier" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" onClick={() => { navigator.clipboard.writeText(text); setDone(true); }} className={ghost}>{done ? "Copié ✓" : label}</button>;
}

/* ---------- Panneau ---------- */

export function EveningOptionsPanel(p: Omit<P, "team">) {
  const [team, setTeam] = useState(false);
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setTeam(TEAM.test(data.user?.email ?? ""))).catch(() => {});
  }, []);
  const q = { ...p, team };
  return (
    <>
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Encore plus</p>
      <LegalCard {...q} />
      <TonightCard {...q} />
      <PayTableCard {...q} />
      <TipsCard {...q} />
      <PlanningCard {...q} />
      <EmailProCard {...q} />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Se faire remarquer</p>
      <PosterCard {...q} />
      <PairingsCard {...q} />
      <TourCard {...q} />
      <BusinessCard {...q} />
      <IdeasCard {...q} />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Réseaux et quartier</p>
      <CompetitorsCard {...q} />
      <MessagesCard {...q} />
      <PubCard {...q} />
    </>
  );
}

/* ---------- 1. Mentions légales ---------- */

function LegalCard({ id, content, busy, save, team }: P) {
  const g0 = { company: "", form: "", siret: "", address: "", director: "", vat: "", capital: "", ...content.legal };
  const [g, setG] = useState(g0);
  const slug = useSlug(id);
  const done = Boolean(content.legal?.company && content.legal?.siret);
  const f = (k: keyof typeof g, ph: string, max: number, extra = "") => (
    <input value={g[k]} onChange={(e) => setG({ ...g, [k]: e.target.value })} maxLength={max} placeholder={ph} className={`${input} mt-2 ${extra}`} />
  );
  return (
    <Card option="mentions" team={team} hot={done} title="Mentions légales et confidentialité"
      text="Obligatoires en France sur tout site d'entreprise. On les écrit pour vous, à jour de ce que votre site collecte vraiment (réservations, newsletter…). Un lien « Mentions légales » s'ajoute en bas du site.">
      {done ? <Ok>✓ Votre site est en règle.</Ok> : <Wait>Remplissez au moins le nom de l&apos;entreprise et le SIRET (sur votre extrait Kbis ou avis INSEE).</Wait>}
      {f("company", "Nom de l'entreprise (ex. SARL Le Bistrot)", 120)}
      <div className="grid grid-cols-2 gap-2">
        {f("form", "Forme (EI, SARL, SAS…)", 60)}
        {f("siret", "SIRET (14 chiffres)", 20)}
      </div>
      {f("address", "Adresse du siège (si différente)", 200)}
      <div className="grid grid-cols-2 gap-2">
        {f("director", "Responsable (gérant)", 80)}
        {f("capital", "Capital (facultatif)", 30)}
      </div>
      {f("vat", "N° de TVA (facultatif)", 20)}
      <button type="button" disabled={busy || (g.siret.replace(/\s/g, "") !== "" && !/^\d{14}$/.test(g.siret.replace(/\s/g, "")))}
        onClick={() => save({ legal: g }, "Mentions légales à jour ✓")} className={`${primary} mt-3`}>Enregistrer</button>
      {g.siret.replace(/\s/g, "") !== "" && !/^\d{14}$/.test(g.siret.replace(/\s/g, "")) && <Err>Le SIRET a 14 chiffres.</Err>}
      {slug && <a href={`/s/${slug}/mentions-legales`} target="_blank" rel="noreferrer" className="mt-2 block text-center text-sm text-clic underline">Voir la page</a>}
    </Card>
  );
}

/* ---------- 3. Tables libres ce soir + plat épuisé ---------- */

function TonightCard({ id, content, busy, save, team }: P) {
  const today = parisDay();
  const live = content.tonight?.date === today;
  const [text, setText] = useState(live ? content.tonight?.text ?? "" : "");
  const [subs, setSubs] = useState<{ contact: string; kind: string }[]>([]);
  const out = new Set(content.soldOut?.date === today ? content.soldOut.items : []);
  const items = content.offer.categories.flatMap((c) => c.items.map((i) => i.name)).filter(Boolean);
  const slug = useSlug(id);
  useEffect(() => {
    if (id.startsWith("exemple-")) return;
    createClient().from("subscribers").select("contact, kind").eq("site_id", id).limit(2000).then(({ data }) => setSubs((data ?? []) as typeof subs));
  }, [id]);
  const emails = subs.filter((s) => s.kind === "email").map((s) => s.contact);
  const phones = subs.filter((s) => s.kind === "sms").map((s) => s.contact);
  const url = slug ? `${typeof window !== "undefined" ? window.location.origin : ""}/s/${slug}#reserver` : "";
  const msg = `${content.brand.name} : ce soir, il nous reste quelques tables${text ? ` (${text})` : ""}. On vous garde une place ? ${url || content.contact.phone}`;
  const toggle = (name: string) => {
    const next = out.has(name) ? [...out].filter((x) => x !== name) : [...out, name];
    void save({ soldOut: next }, out.has(name) ? `« ${name} » de nouveau disponible ✓` : `« ${name} » affiché épuisé ✓`);
  };
  return (
    <Card option="ceSoir" team={team} hot={live || out.size > 0} title="« Il reste des tables ce soir » et plat épuisé"
      text="Un soir calme ? Un geste : un bandeau s'affiche en haut du site (seulement ce soir), et vous prévenez vos clients inscrits par e-mail ou message. Un plat n'est plus là ? Il s'affiche « Épuisé » jusqu'à demain matin.">
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={160} placeholder="Petit mot (facultatif). Ex. terrasse chauffée, dès 19h" className={`${input} mt-3`} />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" disabled={busy} onClick={() => save({ tonight: { text: text.trim() } }, "Bandeau « Il reste des tables ce soir » en ligne ✓")} className={primary}>{live ? "Mettre à jour" : "📣 Il reste des tables ce soir"}</button>
        {live && <button type="button" disabled={busy} onClick={() => save({ tonight: null }, "Bandeau retiré.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Retirer</button>}
      </div>
      {live && (emails.length > 0 || phones.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {emails.length > 0 && <a href={`mailto:?bcc=${emails.slice(0, 80).join(",")}&subject=${encodeURIComponent(`Ce soir chez ${content.brand.name}`)}&body=${encodeURIComponent(msg)}`} className="rounded-full bg-clic px-4 py-2 text-sm font-medium text-white">✉️ Prévenir {emails.length} client{emails.length > 1 ? "s" : ""} par e-mail</a>}
          {phones.length > 0 && <a href={`sms:${phones.slice(0, 40).join(",")}?&body=${encodeURIComponent(msg)}`} className="rounded-full border border-clic/60 px-4 py-2 text-sm font-medium text-clic">💬 Par message ({phones.length})</a>}
        </div>
      )}
      {live && !emails.length && !phones.length && <Muted>Pas encore de clients inscrits : activez « Newsletter et SMS » ou la roue de la chance pour en récupérer.</Muted>}
      {items.length > 0 && (
        <>
          <p className="mt-4 text-sm">Épuisé aujourd&apos;hui <span className="text-[11px] text-muted">(touchez un plat)</span></p>
          <div className="mt-2 flex max-h-52 flex-wrap gap-1.5 overflow-y-auto">
            {items.map((name) => (
              <button key={name} type="button" disabled={busy} onClick={() => toggle(name)}
                className={`rounded-full px-3 py-1 text-xs ${out.has(name) ? "bg-red-500/80 text-white line-through" : "border border-line text-muted"}`}>{name}</button>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

/* ---------- 2. Payer l'addition par code ---------- */

function PayTableCard({ id, content, busy, save, team }: P) {
  const on = content.payTable?.enabled ?? false;
  const [tables, setTables] = useState(content.payTable?.tables ?? 12);
  return (
    <Card option="addition" team={team} hot={on} title="Payer l'addition en scannant un code"
      text="Un petit carton sur chaque table : le client scanne, tape le montant et paie par carte, Apple Pay ou Google Pay. Fini l'attente du terminal, la table se libère plus vite. L'argent arrive sur votre compte.">
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="number" min={1} max={200} value={tables} onChange={(e) => setTables(Math.max(1, Math.min(200, Number(e.target.value) || 1)))} className={`${input} w-24`} /> tables</label>
      <Row><span className="text-sm">{on ? "Activé" : "Activer"}</span>
        <Toggle on={on} label="Addition" disabled={busy} onClick={() => save({ payTable: { enabled: !on, tables } }, on ? "Paiement à table coupé." : "Paiement à table activé ✓")} /></Row>
      {on && <a href={`/tableau-de-bord/sites/${id}/codes-tables`} className={`${ghost} mt-3 block text-center`}>🖨 Imprimer les cartons des tables</a>}
      {on && !content.payAccount && <Wait>Il reste à relier votre compte bancaire (Stripe) dans « Paiements » : sans lui, le client voit « merci de régler sur place ».</Wait>}
      <Muted>Commission SiteClic : 1 % de l&apos;addition. Les frais de carte Stripe s&apos;ajoutent (environ 1,5 %).</Muted>
    </Card>
  );
}

/* ---------- 6. Pourboires ---------- */

function TipsCard({ id, content, busy, save, team }: P) {
  const on = content.tips?.enabled ?? false;
  const [text, setText] = useState(content.tips?.text || "Merci ! Le pourboire est partagé entre toute l'équipe.");
  const slug = useSlug(id);
  return (
    <Card option="pourboires" team={team} hot={on} title="Pourboires en ligne pour l'équipe"
      text="Plus personne n'a de monnaie : vos clients laissent un pourboire par carte en scannant un code (sur la table, au comptoir, sur le ticket). Avec « Payer l'addition », le pourboire est proposé au moment de payer.">
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={160} className={`${input} mt-3`} aria-label="Petit mot" />
      <Row><span className="text-sm">{on ? "Activé" : "Activer"}</span>
        <Toggle on={on} label="Pourboires" disabled={busy} onClick={() => save({ tips: { enabled: !on, text: text.trim() } }, on ? "Pourboires coupés." : "Pourboires en ligne activés ✓")} /></Row>
      {on && slug && !content.payTable?.enabled && <a href={`/tableau-de-bord/sites/${id}/codes-tables`} className={`${ghost} mt-3 block text-center`}>🖨 Imprimer le code « pourboire »</a>}
      <Muted>Commission SiteClic : 3 % du pourboire. Nécessite votre compte bancaire relié (Stripe).</Muted>
    </Card>
  );
}

/* ---------- 5. Planning des employés ---------- */

type ShiftRow = { name: string; days: string[] };
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const monday = (offset = 0) => {
  const d = new Date(`${parisDay()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + offset * 7);
  return d.toISOString().slice(0, 10);
};
const weekLabel = (iso: string) => `Semaine du ${new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" })}`;

function PlanningCard({ id, content, team }: P) {
  const [offset, setOffset] = useState(0);
  const week = monday(offset);
  const [rows, setRows] = useState<ShiftRow[]>([]);
  const [state, setState] = useState<"" | "load" | "save" | "ok">("load");
  const [err, setErr] = useState("");
  useEffect(() => {
    setState("load");
    if (id.startsWith("exemple-")) {
      setRows([{ name: "Léa", days: ["11h-15h", "11h-15h", "", "18h-23h", "18h-23h", "11h-23h", ""] }, { name: "Malik", days: ["", "18h-23h", "18h-23h", "11h-15h", "11h-15h", "", "11h-16h"] }]);
      setState("");
      return;
    }
    const db = createClient();
    db.from("site_schedule").select("rows").eq("site_id", id).eq("week", week).maybeSingle().then(async ({ data }) => {
      if (data?.rows) setRows(data.rows as ShiftRow[]);
      else {
        // Nouvelle semaine : on reprend les prénoms de la semaine d'avant, cases vides.
        const { data: prev } = await db.from("site_schedule").select("rows").eq("site_id", id).lt("week", week).order("week", { ascending: false }).limit(1).maybeSingle();
        const names = ((prev?.rows as ShiftRow[] | undefined) ?? []).map((r) => r.name);
        setRows((names.length ? names : [""]).map((name) => ({ name, days: Array(7).fill("") })));
      }
      setState("");
    });
  }, [id, week]);
  const set = (r: number, d: number, v: string) => setRows((l) => l.map((x, i) => (i === r ? { ...x, days: x.days.map((y, j) => (j === d ? v : y)) } : x)));
  async function store() {
    setState("save");
    setErr("");
    const clean = rows.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim().slice(0, 30), days: r.days.map((d) => d.trim().slice(0, 20)) }));
    const { error } = await createClient().from("site_schedule").upsert({ site_id: id, week, rows: clean, updated_at: new Date().toISOString() });
    if (error) { setErr("Enregistrement impossible (texte SQL 24 pas encore passé ?)."); setState(""); return; }
    setState("ok");
  }
  const text = `Planning ${content.brand.name} · ${weekLabel(week).toLowerCase()}\n${rows.filter((r) => r.name.trim()).map((r) => `${r.name} : ${r.days.map((d, k) => (d ? `${DAYS[k]} ${d}` : "")).filter(Boolean).join(", ") || "repos"}`).join("\n")}`;
  return (
    <Card option="planning" team={team} hot={rows.some((r) => r.name.trim())} title="Planning des employés"
      text="Faites les horaires de la semaine ici. Vos employés les voient sur leur téléphone dans « Mon espace employé » (ajoutez-les dans « Accès employé »), ou envoyez-les sur WhatsApp en un geste.">
      <div className="mt-3 flex items-center justify-between text-sm">
        <button type="button" onClick={() => setOffset((o) => o - 1)} className="px-2 text-muted" aria-label="Semaine précédente">‹</button>
        <span className="font-medium">{weekLabel(week)}</span>
        <button type="button" onClick={() => setOffset((o) => o + 1)} className="px-2 text-muted" aria-label="Semaine suivante">›</button>
      </div>
      {state === "load" ? <Muted>Chargement…</Muted> : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-1 text-xs">
            <thead><tr><th className="w-24 text-left font-normal text-muted">Prénom</th>{DAYS.map((d) => <th key={d} className="font-normal text-muted">{d}</th>)}<th /></tr></thead>
            <tbody>
              {rows.map((r, k) => (
                <tr key={k}>
                  <td><input value={r.name} onChange={(e) => setRows((l) => l.map((x, i) => (i === k ? { ...x, name: e.target.value } : x)))} maxLength={30} placeholder="Prénom" className="w-full rounded-lg border border-line bg-cream px-2 py-1.5 outline-none" /></td>
                  {r.days.map((v, d) => (
                    <td key={d}><input value={v} onChange={(e) => set(k, d, e.target.value)} maxLength={20} placeholder="—" className={`w-full rounded-lg border px-1.5 py-1.5 text-center outline-none ${v ? "border-clic/50 bg-clic/10" : "border-line bg-cream"}`} /></td>
                  ))}
                  <td><button type="button" onClick={() => setRows((l) => l.filter((_, i) => i !== k))} className="px-1 text-muted" aria-label="Retirer">×</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length < 30 && <button type="button" onClick={() => setRows((l) => [...l, { name: "", days: Array(7).fill("") }])} className={`${ghost} mt-2`}>+ Un employé</button>}
      <button type="button" disabled={state === "save" || state === "load"} onClick={store} className={`${primary} mt-3`}>{state === "save" ? "Enregistrement…" : state === "ok" ? "Enregistré ✓" : "Enregistrer le planning"}</button>
      <Err>{err}</Err>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className={`${ghost} mt-2 block text-center`}>Envoyer sur WhatsApp</a>
      <Muted>Écrivez les horaires comme vous voulez : « 9h-15h », « soir », « repos »… Les cases vides = repos.</Muted>
    </Card>
  );
}

/* ---------- 4. Adresse e-mail pro ---------- */

function EmailProCard({ id, content, team }: P) {
  const { get, send } = useServices(id);
  const req = get("email_pro");
  const [domain, setDomain] = useState("");
  const [alias, setAlias] = useState("contact");
  const [forward, setForward] = useState(content.contact.email || "");
  const [err, setErr] = useState("");
  const [working, setWorking] = useState(false);
  useEffect(() => {
    fetch(`/api/sites/${id}/domaine`).then((r) => r.json()).then((d) => d.request?.domain && setDomain(d.request.domain)).catch(() => {});
  }, [id]);
  const address = `${alias || "contact"}@${domain || "votre-adresse.fr"}`;
  async function go() {
    setWorking(true);
    setErr(await send("email_pro", { alias: alias.trim().toLowerCase(), domain: domain.trim().toLowerCase(), forward: forward.trim().toLowerCase() }));
    setWorking(false);
  }
  return (
    <Card option="emailPro" team={team} hot={req?.status === "actif"} title="Adresse e-mail pro"
      text="Une adresse à votre nom, comme contact@votre-resto.fr, au lieu d'une adresse Gmail ou Orange. Les e-mails arrivent dans votre boîte habituelle : rien à changer dans vos habitudes. Va avec l'option « Nom de domaine ».">
      {req?.status === "actif" ? <Ok>✓ {String(req.data.alias)}@{String(req.data.domain)} est active : les e-mails arrivent dans {String(req.data.forward)}.</Ok>
        : req?.status === "demande" ? <Wait>⏳ Demande reçue pour <b>{String(req.data.alias)}@{String(req.data.domain) || "votre adresse"}</b>. Active sous 48 h, on vous prévient.</Wait> : null}
      {req?.status !== "actif" && (
        <>
          <div className="mt-3 flex items-center gap-1">
            <input value={alias} onChange={(e) => setAlias(e.target.value.replace(/[^a-zA-Z0-9._-]/g, ""))} maxLength={40} className={`${input} w-32`} aria-label="Début de l'adresse" />
            <span className="text-muted">@</span>
            <input value={domain} onChange={(e) => setDomain(e.target.value.trim())} maxLength={120} placeholder="votre-resto.fr" className={input} inputMode="url" autoCapitalize="none" aria-label="Nom de domaine" />
          </div>
          <input value={forward} onChange={(e) => setForward(e.target.value)} type="email" maxLength={120} placeholder="Votre e-mail actuel (où tout arrive)" className={`${input} mt-2`} />
          <button type="button" disabled={working || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(forward)} onClick={go} className={`${primary} mt-2`}>{working ? "Envoi…" : `Je veux ${address}`}</button>
          <Err>{err}</Err>
          {!domain && <Muted>Pas encore de nom de domaine ? Demandez-le dans « Votre propre adresse » plus haut, on s&apos;occupe des deux ensemble.</Muted>}
        </>
      )}
    </Card>
  );
}

/* ---------- 7. Affiches et flyers ---------- */

function PosterCard({ id, team }: P) {
  return (
    <Card option="affiches" team={team} title="Affiches et flyers aux couleurs du site"
      text="Une soirée, une promo, l'happy hour, une nouveauté : choisissez, retouchez le titre, et imprimez une affiche A4 ou des flyers A5, avec votre photo et le code pour réserver. Ça fait pro, sans graphiste.">
      <a href={`/tableau-de-bord/sites/${id}/affiche`} className={`${primary} mt-3 block text-center`}>Créer une affiche</a>
    </Card>
  );
}

/* ---------- 8. Accords mets et vins ---------- */

function PairingsCard({ id, content, busy, save, team, onSaved }: P) {
  const [wines, setWines] = useState("");
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState("");
  const list = Object.entries(content.pairings ?? {});
  async function go() {
    setWorking(true);
    setErr("");
    const { ok, d } = await post(`/api/sites/${id}/accords`, { wines });
    if (ok && d.content) onSaved(d.content); else setErr(d.error || "L'IA n'a pas pu proposer les accords.");
    setWorking(false);
  }
  return (
    <Card option="accords" team={team} hot={list.length > 0} title="Accords mets et vins par l'IA"
      text="Sous chaque plat de votre carte, un vin conseillé, comme un sommelier. Collez votre carte des vins pour que l'IA choisisse parmi vos bouteilles. Vos clients commandent plus facilement une bouteille.">
      <textarea value={wines} onChange={(e) => setWines(e.target.value)} rows={3} maxLength={4000} placeholder="Votre carte des vins (facultatif) : un vin par ligne" className={`${input} mt-3`} />
      <button type="button" disabled={busy || working} onClick={go} className={`${primary} mt-2`}>{working ? "Le sommelier réfléchit…" : list.length ? "Refaire les accords" : "Proposer les accords"}</button>
      <Err>{err}</Err>
      {list.length > 0 && (
        <ul className="mt-3 max-h-60 space-y-1.5 overflow-y-auto text-sm">
          {list.map(([dish, wine]) => (
            <li key={dish} className="flex items-start justify-between gap-2">
              <span><b className="font-medium">{dish}</b> <span className="text-muted">· {wine}</span></span>
              <button type="button" disabled={busy} onClick={() => save({ pairings: Object.fromEntries(list.filter(([k]) => k !== dish)) }, "Accord retiré.")} className="shrink-0 text-xs text-muted underline">Retirer</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------- 12. Visite de la salle ---------- */

type Room = { name: string; photo: string };

function TourCard({ id, content, busy, save, team }: P) {
  const [rooms, setRooms] = useState<Room[]>(content.tour?.rooms ?? []);
  const [name, setName] = useState("La salle");
  const [up, setUp] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const on = content.tour?.enabled ?? false;
  async function add(file: File | undefined) {
    if (!file) return;
    setUp(true);
    setErr("");
    try {
      const photo = await uploadPhoto(file, id);
      setRooms((l) => [...l, { name: name.trim() || `Pièce ${l.length + 1}`, photo }].slice(0, 8));
      setName("");
    } catch (e) {
      setErr(friendlyError(e, "Envoi impossible."));
    } finally {
      setUp(false);
      if (ref.current) ref.current.value = "";
    }
  }
  return (
    <Card option="visite" team={team} hot={on} title="Visite de la salle en photos"
      text="Entrée, salle, terrasse, salon privé… Vos clients visitent avant de venir, en grand, avec un léger mouvement comme une vidéo. Idéal pour les mariages, groupes et privatisations. Une photo par pièce, prise en largeur.">
      {rooms.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {rooms.map((r, k) => (
            <div key={r.photo} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.photo} alt="" className="h-20 w-full rounded-lg object-cover" />
              <input value={r.name} onChange={(e) => setRooms((l) => l.map((x, i) => (i === k ? { ...x, name: e.target.value } : x)))} maxLength={40} className="mt-1 w-full rounded-md border border-line bg-cream px-1.5 py-1 text-xs outline-none" aria-label="Nom de la pièce" />
              <button type="button" onClick={() => setRooms((l) => l.filter((_, i) => i !== k))} className="absolute right-0.5 top-0.5 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-xs text-white" aria-label="Retirer">✕</button>
            </div>
          ))}
        </div>
      )}
      {rooms.length < 8 && (
        <div className="mt-3 flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Nom de la pièce (ex. La terrasse)" className={input} />
          <button type="button" disabled={up} onClick={() => ref.current?.click()} className={ghost}>{up ? "Envoi…" : "📷 Photo"}</button>
          <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => add(e.target.files?.[0])} />
        </div>
      )}
      <Err>{err}</Err>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !rooms.length} onClick={() => save({ tour: { enabled: true, rooms: rooms.map((r) => ({ name: r.name.trim() || "La salle", photo: r.photo })) } }, "Visite en ligne ✓")} className={primary}>{on ? "Mettre à jour" : "Mettre la visite sur le site"}</button>
        {on && <button type="button" disabled={busy} onClick={() => save({ tour: { enabled: false, rooms } }, "Visite retirée.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Retirer</button>}
      </div>
    </Card>
  );
}

/* ---------- 9. Commandes des entreprises ---------- */

function BusinessCard({ content, busy, save, team }: P) {
  const b = { enabled: false, min: 5, text: "", delivery: true, ...content.business };
  const [min, setMin] = useState(b.min);
  const [text, setText] = useState(b.text || "Plateaux repas, petits-déjeuners et buffets pour vos réunions. Commande la veille avant 16 h.");
  const [delivery, setDelivery] = useState(b.delivery);
  const body = (enabled: boolean) => ({ business: { enabled, min, text: text.trim(), delivery } });
  return (
    <Card option="entreprises" team={team} hot={b.enabled} title="Commandes des entreprises"
      text="Les bureaux, agences et artisans du coin commandent pour leurs réunions : plateaux repas, petits-déjeuners, buffets. Gros paniers, clients fidèles. La demande arrive dans « Réservations », avec un bouton pour faire la facture.">
      <label className="mt-3 flex items-center gap-2 text-sm">À partir de <input type="number" min={1} max={500} value={min} onChange={(e) => setMin(Math.max(1, Number(e.target.value) || 1))} className={`${input} w-24`} /> personnes</label>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} className={`${input} mt-2`} aria-label="Texte" />
      <Row><span className="text-sm">Vous livrez</span><Toggle on={delivery} label="Livraison" onClick={() => setDelivery(!delivery)} /></Row>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy} onClick={() => save(body(true), "Commandes des entreprises en ligne ✓")} className={primary}>{b.enabled ? "Mettre à jour" : "Ouvrir aux entreprises"}</button>
        {b.enabled && <button type="button" disabled={busy} onClick={() => save(body(false), "Encadré entreprises retiré.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Retirer</button>}
      </div>
    </Card>
  );
}

/* ---------- 10. Boîte à idées et sondage ---------- */

type Idea = { id: string; choice: string; text: string; created_at: string };

function IdeasCard({ id, content, busy, save, team }: P) {
  const i0 = { enabled: false, question: "", choices: [] as string[], ...content.ideas };
  const [question, setQuestion] = useState(i0.question || "Qu'aimeriez-vous voir à la carte ?");
  const [choices, setChoices] = useState((i0.choices.length ? i0.choices : ["Un brunch le dimanche", "Plus de plats végétariens", "Des soirées à thème"]).join("\n"));
  const [list, setList] = useState<Idea[]>([]);
  useEffect(() => {
    if (!i0.enabled || id.startsWith("exemple-")) return;
    createClient().from("site_ideas").select("id, choice, text, created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(300)
      .then(({ data }) => setList((data ?? []) as Idea[]));
  }, [id, i0.enabled]);
  const opts = choices.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 5);
  const counts = opts.map((o) => ({ o, n: list.filter((x) => x.choice === o).length }));
  const total = counts.reduce((s, c) => s + c.n, 0);
  const texts = list.filter((x) => x.text);
  return (
    <Card option="idees" team={team} hot={i0.enabled} title="Boîte à idées et petit sondage"
      text="Vos clients votent et laissent leurs idées, de façon anonyme. Vous savez enfin ce qu'ils veulent (et ils se sentent écoutés).">
      <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={140} placeholder="Question du sondage (facultatif)" className={`${input} mt-3`} />
      <textarea value={choices} onChange={(e) => setChoices(e.target.value)} rows={3} maxLength={320} placeholder="Une réponse par ligne (2 à 5)" className={`${input} mt-2`} />
      <Row><span className="text-sm">{i0.enabled ? "Affiché sur le site" : "Afficher sur le site"}</span>
        <Toggle on={i0.enabled} label="Boîte à idées" disabled={busy} onClick={() => save({ ideas: { enabled: !i0.enabled, question: question.trim(), choices: opts } }, i0.enabled ? "Boîte à idées retirée." : "Boîte à idées en ligne ✓")} /></Row>
      {i0.enabled && <button type="button" disabled={busy} onClick={() => save({ ideas: { enabled: true, question: question.trim(), choices: opts } }, "Sondage mis à jour ✓")} className={`${ghost} mt-2`}>Enregistrer les changements</button>}
      {total > 0 && (
        <div className="mt-3 space-y-1.5">
          {counts.map(({ o, n }) => (
            <div key={o} className="text-xs">
              <div className="flex justify-between"><span>{o}</span><b>{Math.round((n / total) * 100)} %</b></div>
              <div className="mt-0.5 h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-clic" style={{ width: `${(n / total) * 100}%` }} /></div>
            </div>
          ))}
          <p className="text-[11px] text-muted">{total} vote{total > 1 ? "s" : ""}</p>
        </div>
      )}
      {texts.length > 0 && (
        <ul className="mt-3 max-h-52 space-y-1.5 overflow-y-auto text-sm">
          {texts.map((x) => <li key={x.id} className="rounded-lg bg-white/5 px-3 py-2">💡 {x.text} <span className="text-[11px] text-muted">· {new Date(x.created_at).toLocaleDateString("fr-FR")}</span></li>)}
        </ul>
      )}
    </Card>
  );
}

/* ---------- 11. Surveiller les concurrents ---------- */

type Report = { id: string; body: string; created_at: string };

function CompetitorsCard({ id, team }: P) {
  const [reports, setReports] = useState<Report[]>([]);
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch(`/api/sites/${id}/concurrents`).then((r) => r.json()).then((d) => setReports(d.reports ?? [])).catch(() => {});
  }, [id]);
  async function go() {
    setWorking(true);
    setErr("");
    const { ok, d } = await post(`/api/sites/${id}/concurrents`, {});
    if (ok && d.report) setReports((l) => [d.report, ...l]); else setErr(d.error || "La recherche n'a pas abouti.");
    setWorking(false);
  }
  const last = reports[0];
  return (
    <Card option="concurrents" team={team} hot={Boolean(last)} title="Surveiller les concurrents"
      text="Une fois par mois, l'IA regarde sur internet les commerces comme le vôtre autour de vous : leurs notes Google, leurs prix, ce qu'ils font de nouveau. Puis elle vous donne 3 idées pour faire mieux.">
      <button type="button" disabled={working} onClick={go} className={`${primary} mt-3`}>{working ? "Recherche en cours (1 à 2 minutes)…" : last ? "Nouveau rapport" : "Lancer mon premier rapport"}</button>
      <Err>{err}</Err>
      {last && (
        <div className="mt-3 rounded-xl border border-line p-3">
          <p className="text-[11px] uppercase tracking-widest text-muted">Rapport du {new Date(last.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</p>
          <div className="mt-2 max-h-80 overflow-y-auto whitespace-pre-line text-sm leading-relaxed">{last.body}</div>
        </div>
      )}
    </Card>
  );
}

/* ---------- 13. Réponses Instagram et Facebook ---------- */

function MessagesCard({ id, content, team }: P) {
  const { get, send } = useServices(id);
  const req = get("messages");
  const [message, setMessage] = useState("");
  const [replies, setReplies] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setWorking(true);
    setErr("");
    const { ok, d } = await post(`/api/sites/${id}/message-reponse`, { message });
    if (ok && d.replies) setReplies(d.replies); else setErr(d.error || "L'IA n'a pas pu répondre.");
    setWorking(false);
  }
  async function ask(stop: boolean) {
    setErr(await send("messages", { instagram: content.links?.instagram ?? "", facebook: content.links?.facebook ?? "", auto: true }, stop));
  }
  return (
    <Card option="messages" team={team} hot={req?.status === "actif"} title="Réponses aux messages Instagram et Facebook"
      text="« Vous êtes ouverts dimanche ? », « Il reste de la place ce soir ? » : l'IA répond avec vos vrais horaires, votre carte et le lien pour réserver. Collez un message ci-dessous, ou demandez le mode automatique.">
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} maxLength={2000} placeholder="Collez le message reçu" className={`${input} mt-3`} />
      <button type="button" disabled={working || message.trim().length < 2} onClick={go} className={`${primary} mt-2`}>{working ? "L'IA écrit…" : "Écrire la réponse"}</button>
      <Err>{err}</Err>
      {replies.map((r, k) => (
        <div key={k} className="mt-3 rounded-xl border border-line p-3">
          <p className="whitespace-pre-line text-sm">{r}</p>
          <div className="mt-2"><CopyBtn text={r} /></div>
        </div>
      ))}
      <div className="mt-4 border-t border-line pt-3">
        <p className="text-sm font-medium">Mode automatique</p>
        {req?.status === "actif" ? <Ok>✓ L&apos;IA répond toute seule à vos messages, 24 h sur 24.</Ok>
          : req?.status === "demande" ? <Wait>⏳ Demande reçue. On relie votre compte avec vous (Instagram et Facebook doivent valider, compter 1 à 3 semaines).</Wait>
          : <Muted>L&apos;IA répond toute seule, même la nuit. Il faut un compte Instagram professionnel relié à une page Facebook ; on s&apos;occupe du branchement avec vous.</Muted>}
        {req?.status === "actif" || req?.status === "demande"
          ? <button type="button" onClick={() => ask(true)} className="mt-2 text-sm text-muted underline">Arrêter</button>
          : <button type="button" onClick={() => ask(false)} className={`${ghost} mt-2`}>Demander le mode automatique</button>}
      </div>
    </Card>
  );
}

/* ---------- 14. Pub Instagram du quartier ---------- */

function PubCard({ id, team }: P) {
  const { get, send } = useServices(id);
  const req = get("pub");
  const [goal, setGoal] = useState("Faire découvrir le restaurant aux gens du quartier");
  const [texts, setTexts] = useState<string[]>([]);
  const [pick, setPick] = useState(0);
  const [budget, setBudget] = useState(20);
  const [radius, setRadius] = useState(5);
  const [weeks, setWeeks] = useState(2);
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState("");
  async function write() {
    setWorking(true);
    setErr("");
    const { ok, d } = await post(`/api/sites/${id}/pub-texte`, { goal });
    if (ok && d.texts) { setTexts(d.texts); setPick(0); } else setErr(d.error || "L'IA n'a pas pu écrire la pub.");
    setWorking(false);
  }
  async function launch() {
    setErr(await send("pub", { goal: goal.trim(), text: texts[pick] ?? "", budget, radius, weeks }));
  }
  const chip = (on: boolean) => `rounded-full px-3 py-1 text-xs ${on ? "bg-clic text-white" : "border border-line text-muted"}`;
  return (
    <Card option="pub" team={team} hot={req?.status === "actif"} title="Pub Instagram du quartier"
      text="Votre pub montrée aux gens qui habitent ou passent autour de chez vous, sur Instagram et Facebook. L'IA écrit le texte, vous choisissez le budget, on lance et on suit la pub pour vous.">
      {req?.status === "actif" ? <Ok>✓ Votre pub tourne ({String(req.data.budget)} € par semaine, {String(req.data.radius)} km autour).</Ok>
        : req?.status === "demande" ? <Wait>⏳ Demande reçue : on prépare votre pub et on vous envoie l&apos;aperçu avant de la lancer.</Wait> : null}
      <input value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={200} placeholder="Que voulez-vous mettre en avant ?" className={`${input} mt-3`} />
      <button type="button" disabled={working || goal.trim().length < 2} onClick={write} className={`${ghost} mt-2 w-full`}>{working ? "L'IA écrit…" : texts.length ? "Autres textes" : "✨ L'IA écrit la pub"}</button>
      {texts.map((t, k) => (
        <button key={k} type="button" onClick={() => setPick(k)} className={`mt-2 block w-full rounded-xl border p-3 text-left text-sm ${pick === k ? "border-clic bg-clic/10" : "border-line"}`}>{t}</button>
      ))}
      <p className="mt-3 text-sm">Budget par semaine</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{[10, 20, 50, 100].map((b) => <button key={b} type="button" onClick={() => setBudget(b)} className={chip(budget === b)}>{b} €</button>)}</div>
      <p className="mt-3 text-sm">Autour de chez vous</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{[2, 5, 10, 20].map((r) => <button key={r} type="button" onClick={() => setRadius(r)} className={chip(radius === r)}>{r} km</button>)}</div>
      <p className="mt-3 text-sm">Pendant</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{[1, 2, 4].map((w) => <button key={w} type="button" onClick={() => setWeeks(w)} className={chip(weeks === w)}>{w} semaine{w > 1 ? "s" : ""}</button>)}</div>
      <button type="button" disabled={!texts.length} onClick={launch} className={`${primary} mt-3`}>Demander le lancement · {budget * weeks} € de pub au total</button>
      <Err>{err}</Err>
      <Muted>Le budget de pub est payé à Instagram (Meta), en plus de l&apos;option. Rien n&apos;est lancé sans votre accord sur l&apos;aperçu.</Muted>
    </Card>
  );
}
