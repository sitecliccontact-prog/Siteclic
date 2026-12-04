"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SiteContent } from "@/lib/site/schema";
import { Badge, Card, ghost, input, primary, TEAM, Toggle } from "./OptionsPanel";

/* Nouvelles options du 04/12/2026, côté commerçant. Chaque carte s'enregistre tout de suite (sans « Publier »). */

type Save = (body: object, ok: string) => Promise<void>;
type P = { id: string; content: SiteContent; busy: boolean; save: Save; team: boolean; onSaved: (c: SiteContent) => void };

const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const parisDay = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const Row = ({ children }: { children: React.ReactNode }) => <div className="mt-3 flex items-center justify-between gap-3">{children}</div>;
const Muted = ({ children }: { children: React.ReactNode }) => <p className="mt-2 text-[11px] leading-relaxed text-muted">{children}</p>;

/** Réduit une photo (max 1600 px, JPEG) avant de l'envoyer à l'IA : plus rapide et moins cher. */
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * k);
  cv.height = Math.round(img.height * k);
  cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.85);
}

async function post(url: string, body: object) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await res?.json().catch(() => ({}));
  return { ok: Boolean(res?.ok), d: d ?? {} };
}

/* ---------- Ardoise en photo (dans la carte « Menu du jour ») ---------- */

export function SlatePhoto({ id, onRead }: { id: string; onRead: (title: string, text: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState("");
  async function go(file: File | undefined) {
    if (!file) return;
    setWorking(true);
    setMsg("L'IA lit votre ardoise…");
    try {
      const { ok, d } = await post(`/api/sites/${id}/ardoise`, { image: await shrink(file) });
      if (ok && d.text) { onRead(d.title, d.text); setMsg("Relisez, puis touchez « Afficher sur mon site »."); }
      else setMsg(d.error || "Je n'arrive pas à lire la photo. Réessayez.");
    } catch {
      setMsg("Photo illisible. Réessayez.");
    }
    setWorking(false);
    if (ref.current) ref.current.value = "";
  }
  return (
    <div className="mt-2">
      <input ref={ref} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => go(e.target.files?.[0])} />
      <button type="button" disabled={working} onClick={() => ref.current?.click()} className="w-full rounded-full border border-clic/60 py-2.5 text-sm font-medium text-clic disabled:opacity-40">
        {working ? "Lecture de l'ardoise…" : "📷 Prendre l'ardoise en photo"}
      </button>
      {msg && <p className="mt-1 text-xs text-muted" role="status">{msg}</p>}
    </div>
  );
}

/* ---------- Panneau ---------- */

export function NewOptionsPanel(p: Omit<P, "team">) {
  const [team, setTeam] = useState(false);
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setTeam(TEAM.test(data.user?.email ?? ""))).catch(() => {});
  }, []);
  const q = { ...p, team };
  return (
    <>
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Nouveautés</p>
      <RemindersCard {...q} />
      <LanguagesCard {...q} />
      <ReviewReplyCard {...q} />
      <CakesCard {...q} />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Faire venir des clients</p>
      <WheelCard {...q} />
      <BirthdayCard {...q} />
      <WinbackCard {...q} />
      <NewsCard {...q} />
      <GoogleCard {...q} />
      <LinksCard {...q} />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Restos et commerces</p>
      <GroupsCard {...q} />
      <HappyCard {...q} />
      <ScreenCard {...q} />
      <FeedbackCard {...q} />
      <PlansCard {...q} />
      <p className="mt-4 text-xs font-medium uppercase tracking-[0.18em] text-muted">Autres métiers</p>
      <StayCard {...q} />
      <QuoteCard {...q} />
      <StaffCard {...q} />
      <PhoneCard {...q} />
    </>
  );
}

/* ---------- Rappels automatiques ---------- */

function RemindersCard({ content, busy, save, team }: P) {
  const r = { enabled: false, sms: false, ...content.reminders };
  return (
    <Card option="rappels" team={team} hot={r.enabled} title="Rappels automatiques la veille"
      text="La veille de chaque réservation, rendez-vous ou soirée, le client reçoit tout seul un petit rappel. Moins de clients qui oublient, moins de tables vides.">
      <Row><span className="text-sm">Rappel par e-mail (gratuit)</span>
        <Toggle on={r.enabled} label="Rappels" disabled={busy} onClick={() => save({ reminders: { ...r, enabled: !r.enabled } }, r.enabled ? "Rappels coupés." : "Rappels automatiques activés ✓")} /></Row>
      <Row><span className="text-sm">Aussi par SMS si pas d&apos;e-mail <span className="text-[11px] text-muted">(100 SMS par mois)</span></span>
        <Toggle on={r.sms} label="SMS" disabled={busy || !r.enabled} onClick={() => save({ reminders: { ...r, sms: !r.sms } }, r.sms ? "SMS coupés." : "Rappels par SMS activés ✓")} /></Row>
      <Muted>Le formulaire de réservation demande alors un e-mail (facultatif) pour le rappel. Envoi chaque jour vers 17 h.</Muted>
    </Card>
  );
}

/* ---------- Espagnol, allemand, italien ---------- */

const LANGS = [{ id: "es", name: "Espagnol", flag: "🇪🇸" }, { id: "de", name: "Allemand", flag: "🇩🇪" }, { id: "it", name: "Italien", flag: "🇮🇹" }] as const;

function LanguagesCard({ id, content, busy, team, onSaved }: P) {
  const [working, setWorking] = useState("");
  const [msg, setMsg] = useState("");
  const tr = (content.translations ?? {}) as Record<string, unknown>;
  async function go(lang: string, name: string) {
    setWorking(lang);
    setMsg(`Traduction en ${name.toLowerCase()}… (environ 30 secondes)`);
    const res = await fetch(`/api/sites/${id}/traduire?lang=${lang}`, { method: "POST" }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.content) { onSaved(d.content); setMsg(`Votre site existe en ${name.toLowerCase()} ✓ Bouton « ${lang.toUpperCase()} » en haut du site.`); }
    else setMsg(d?.error || "La traduction a échoué. Réessayez.");
    setWorking("");
  }
  return (
    <Card option="langues" team={team} hot={LANGS.some((l) => tr[l.id])} title="Mon site en espagnol, allemand, italien"
      text="Pour les touristes : votre site et votre carte dans leur langue, en un geste. Traduit une fois par l'IA (l'anglais est dans « Mon site en anglais »).">
      <div className="mt-3 grid gap-2">
        {LANGS.map((l) => (
          <button key={l.id} type="button" disabled={busy || Boolean(working)} onClick={() => go(l.id, l.name)} className={`${ghost} flex items-center justify-between`}>
            <span>{l.flag} {l.name}</span>
            <span className="text-xs text-muted">{working === l.id ? "Traduction…" : tr[`${l.id}At`] ? `✓ fait le ${new Date(String(tr[`${l.id}At`])).toLocaleDateString("fr-FR")} · refaire` : "Traduire"}</span>
          </button>
        ))}
      </div>
      {msg && <p className="mt-2 text-xs text-muted" role="status">{msg}</p>}
    </Card>
  );
}

/* ---------- Réponses aux avis Google ---------- */

function ReviewReplyCard({ id, team }: P) {
  const [review, setReview] = useState("");
  const [stars, setStars] = useState(5);
  const [replies, setReplies] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(-1);
  async function go() {
    setWorking(true);
    setMsg("");
    const { ok, d } = await post(`/api/sites/${id}/reponse-avis`, { review, stars });
    if (ok && d.replies) setReplies(d.replies); else setMsg(d.error || "L'IA n'a pas pu écrire la réponse.");
    setWorking(false);
  }
  return (
    <Card option="reponsesAvis" team={team} title="Répondre aux avis Google"
      text="Copiez un avis Google ici : l'IA écrit une réponse polie et personnelle. Répondre à tous les avis fait monter votre fiche sur Google.">
      <textarea value={review} onChange={(e) => setReview(e.target.value)} rows={3} maxLength={3000} placeholder="Collez le texte de l'avis" className={`${input} mt-3`} />
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setStars(n)} aria-label={`${n} étoiles`} className={`text-2xl ${n <= stars ? "text-clic" : "text-white/20"}`}>★</button>
        ))}
      </div>
      <button type="button" disabled={working || review.trim().length < 3} onClick={go} className={`${primary} mt-2`}>{working ? "L'IA écrit…" : "Écrire la réponse"}</button>
      {msg && <p className="mt-2 text-xs text-red-400">{msg}</p>}
      {replies.map((r, k) => (
        <div key={k} className="mt-3 rounded-xl border border-line p-3">
          <p className="whitespace-pre-line text-sm">{r}</p>
          <button type="button" onClick={() => { navigator.clipboard.writeText(r); setCopied(k); }} className={`${ghost} mt-2`}>{copied === k ? "Copié ✓" : "Copier"}</button>
        </div>
      ))}
      {replies.length > 0 && <Muted>Ensuite : ouvrez votre fiche Google, touchez l&apos;avis, « Répondre », et collez.</Muted>}
    </Card>
  );
}

/* ---------- Gâteaux sur commande ---------- */

function CakesCard({ content, busy, save, team }: P) {
  const c0 = content.cakes;
  const [sizes, setSizes] = useState(c0?.sizes.length ? c0.sizes : [{ label: "6 parts", price: "" }, { label: "8 parts", price: "" }, { label: "12 parts", price: "" }]);
  const [flavors, setFlavors] = useState((c0?.flavors ?? ["Fraisier", "Chocolat", "Framboisier"]).join(", "));
  const [leadDays, setLead] = useState(c0?.leadDays ?? 2);
  const [deposit, setDeposit] = useState(c0?.deposit ?? 30);
  const [text, setText] = useState(c0?.text ?? "");
  const on = c0?.enabled ?? false;
  const body = (enabled: boolean) => ({ cakes: {
    enabled, sizes: sizes.filter((s) => s.label.trim()).map((s) => ({ label: s.label.trim(), price: s.price.trim() })),
    flavors: flavors.split(",").map((f) => f.trim()).filter(Boolean).slice(0, 12), leadDays, deposit, text: text.trim(),
  } });
  return (
    <Card option="gateaux" team={team} hot={on} title="Gâteaux personnalisés sur commande"
      text="Anniversaires, baptêmes, fêtes : le client choisit la taille, le parfum, le texte écrit dessus et le jour de retrait. La commande arrive dans « Réservations ».">
      <p className="mt-3 text-sm">Tailles et prix</p>
      {sizes.map((s, k) => (
        <div key={k} className="mt-2 grid grid-cols-[1fr_110px_auto] gap-2">
          <input value={s.label} onChange={(e) => setSizes((l) => l.map((x, i) => (i === k ? { ...x, label: e.target.value } : x)))} maxLength={40} placeholder="6 parts" className={input} />
          <input value={s.price} onChange={(e) => setSizes((l) => l.map((x, i) => (i === k ? { ...x, price: e.target.value } : x)))} maxLength={20} placeholder="28 €" className={input} />
          <button type="button" onClick={() => setSizes((l) => l.filter((_, i) => i !== k))} className="px-2 text-muted" aria-label="Retirer">×</button>
        </div>
      ))}
      {sizes.length < 8 && <button type="button" onClick={() => setSizes((l) => [...l, { label: "", price: "" }])} className={`${ghost} mt-2`}>+ Une taille</button>}
      <input value={flavors} onChange={(e) => setFlavors(e.target.value)} maxLength={400} placeholder="Parfums, séparés par des virgules" className={`${input} mt-3`} />
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <label className="flex items-center gap-2"><input type="number" min={0} max={30} value={leadDays} onChange={(e) => setLead(Math.max(0, Math.min(30, Number(e.target.value) || 0)))} className={input} /> jours avant</label>
        <label className="flex items-center gap-2"><input type="number" min={0} max={100} value={deposit} onChange={(e) => setDeposit(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} className={input} /> % d&apos;acompte</label>
      </div>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Phrase d'accueil (facultatif). Ex. Faits maison, sur commande" className={`${input} mt-2`} />
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !sizes.some((s) => s.label.trim())} onClick={() => save(body(true), "Commande de gâteaux en ligne ✓")} className={primary}>{on ? "Mettre à jour" : "Ouvrir les commandes"}</button>
        {on && <button type="button" disabled={busy} onClick={() => save(body(false), "Commandes de gâteaux fermées.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Fermer</button>}
      </div>
      <Muted>L&apos;acompte est indiqué au client ; le paiement en ligne de l&apos;acompte s&apos;activera avec votre compte Stripe.</Muted>
    </Card>
  );
}

/* ---------- Roue de la chance ---------- */

function WheelCard({ content, busy, save, team }: P) {
  const on = content.wheel?.enabled ?? false;
  const [prizes, setPrizes] = useState((content.wheel?.prizes.length ? content.wheel.prizes : ["Un café offert", "-10 % sur l'addition", "Un dessert offert", "Une boisson offerte"]).join("\n"));
  const list = prizes.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 6);
  return (
    <Card option="roue" team={team} hot={on} title="Roue de la chance"
      text="Un jeu sur votre site : le visiteur laisse son e-mail pour tourner la roue et gagner un petit cadeau. Vous récupérez des e-mails de clients pour vos newsletters. Un seul essai par e-mail.">
      <textarea value={prizes} onChange={(e) => setPrizes(e.target.value)} rows={5} maxLength={300} placeholder="Un lot par ligne (2 à 6)" className={`${input} mt-3`} />
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || list.length < 2} onClick={() => save({ wheel: { enabled: true, prizes: list } }, "Roue de la chance en ligne ✓")} className={primary}>{on ? "Mettre à jour les lots" : "Lancer le jeu"}</button>
        {on && <button type="button" disabled={busy} onClick={() => save({ wheel: { enabled: false, prizes: list } }, "Jeu arrêté.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Arrêter</button>}
      </div>
      <Muted>Les e-mails arrivent dans « Newsletter et SMS » et dans « Inscrits et candidatures ».</Muted>
    </Card>
  );
}

/* ---------- Anniversaire ---------- */

function BirthdayCard({ content, busy, save, team }: P) {
  const on = content.birthday?.enabled ?? false;
  const [offer, setOffer] = useState(content.birthday?.offer ?? "Le dessert vous est offert");
  return (
    <Card option="anniversaire" team={team} hot={on} title="Cadeau d'anniversaire automatique"
      text="Vos clients laissent le jour de leur anniversaire. Le jour J, ils reçoivent tout seuls un e-mail de votre part avec un petit cadeau. Ils reviennent fêter ça chez vous.">
      <input value={offer} onChange={(e) => setOffer(e.target.value)} maxLength={120} placeholder="Ex. Le dessert vous est offert" className={`${input} mt-3`} />
      <Row><span className="text-sm">{on ? "Activé" : "Activer"}</span>
        <Toggle on={on} label="Anniversaire" disabled={busy} onClick={() => save({ birthday: { enabled: !on, offer: offer.trim() } }, on ? "Cadeau d'anniversaire coupé." : "Cadeau d'anniversaire activé ✓")} /></Row>
    </Card>
  );
}

/* ---------- Relance des clients absents ---------- */

function WinbackCard({ content, busy, save, team }: P) {
  const w = { enabled: false, months: 2, offer: "Un café offert à votre prochaine visite", ...content.winback };
  const [months, setMonths] = useState(w.months);
  const [offer, setOffer] = useState(w.offer);
  return (
    <Card option="relance" team={team} hot={w.enabled} title="Relance des clients absents"
      text="Un client qui a réservé avec son e-mail et qu'on n'a pas revu depuis quelques mois reçoit tout seul : « Vous nous manquez ! » avec une petite offre.">
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[1, 2, 3, 6].map((m) => <button key={m} type="button" onClick={() => setMonths(m)} className={`rounded-full px-3 py-1 text-xs ${months === m ? "bg-clic text-white" : "border border-line text-muted"}`}>{m} mois</button>)}
      </div>
      <input value={offer} onChange={(e) => setOffer(e.target.value)} maxLength={120} className={`${input} mt-2`} placeholder="L'offre pour les faire revenir" />
      <Row><span className="text-sm">{w.enabled ? "Activé" : "Activer"}</span>
        <Toggle on={w.enabled} label="Relance" disabled={busy} onClick={() => save({ winback: { enabled: !w.enabled, months, offer: offer.trim() } }, w.enabled ? "Relance coupée." : "Relance automatique activée ✓")} /></Row>
    </Card>
  );
}

/* ---------- Actualités ---------- */

type News = NonNullable<SiteContent["news"]>[number];

function NewsCard({ id, content, busy, save, team }: P) {
  const [list, setList] = useState<News[]>(content.news ?? []);
  const [topic, setTopic] = useState("");
  const [draft, setDraft] = useState<{ title: string; text: string } | null>(null);
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState("");
  async function write() {
    setWorking(true);
    setMsg("");
    const { ok, d } = await post(`/api/sites/${id}/actualite`, { topic });
    if (ok && d.text) setDraft({ title: d.title, text: d.text }); else setMsg(d.error || "L'IA n'a pas pu écrire l'article.");
    setWorking(false);
  }
  async function publish() {
    if (!draft) return;
    const next = [{ id: Math.random().toString(36).slice(2, 8), title: draft.title.trim(), text: draft.text.trim(), date: parisDay(), photo: "" }, ...list].slice(0, 12);
    await save({ news: next }, "Article en ligne ✓");
    setList(next);
    setDraft(null);
    setTopic("");
  }
  return (
    <Card option="actualites" team={team} hot={list.length > 0} title="Actualités écrites par l'IA"
      text="Dites en deux mots ce qui se passe (nouveau plat, arrivage, vacances, coulisses) : l'IA écrit un court article. Un site qui bouge sort mieux sur Google. 4 articles par mois.">
      <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={2} maxLength={400} placeholder="Ex. les premières truffes de la saison arrivent vendredi" className={`${input} mt-3`} />
      <button type="button" disabled={busy || working || topic.trim().length < 3} onClick={write} className={`${primary} mt-2`}>{working ? "L'IA écrit…" : "L'IA écrit l'article"}</button>
      {msg && <p className="mt-2 text-xs text-red-400">{msg}</p>}
      {draft && (
        <div className="mt-3 space-y-2">
          <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={100} className={input} aria-label="Titre" />
          <textarea value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} rows={8} maxLength={2500} className={input} aria-label="Texte" />
          <button type="button" disabled={busy} onClick={publish} className={primary}>Publier sur mon site</button>
        </div>
      )}
      {list.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {list.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{n.title}</span>
              <button type="button" disabled={busy} onClick={async () => { const next = list.filter((x) => x.id !== n.id); await save({ news: next }, "Article retiré."); setList(next); }} className="shrink-0 text-xs text-muted underline">Retirer</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ---------- Bien sortir sur Google ---------- */

function GoogleCard({ id, content, busy, team, onSaved }: P) {
  const [working, setWorking] = useState(false);
  const [tips, setTips] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const s = content.seoLocal;
  async function go() {
    setWorking(true);
    setMsg("");
    const { ok, d } = await post(`/api/sites/${id}/google`, {});
    if (ok && d.content) { onSaved(d.content); setTips(d.tips ?? []); setMsg("Votre site est optimisé pour Google ✓"); }
    else setMsg(d.error || "L'IA n'a pas pu optimiser le site.");
    setWorking(false);
  }
  return (
    <Card option="google" team={team} hot={Boolean(s?.at)} title="Bien sortir sur Google"
      text="L'IA règle ce que Google lit sur votre site (titre, description, recherches des gens du coin comme « boulangerie Sanary ») et vous donne 3 conseils simples.">
      {s?.at && (
        <div className="mt-3 rounded-xl bg-white/5 p-3 text-xs">
          <p className="font-medium text-ink">{content.seo.title}</p>
          <p className="mt-1 text-muted">{content.seo.description}</p>
          <p className="mt-2 text-clic">{s.keywords.join(" · ")}</p>
        </div>
      )}
      <button type="button" disabled={busy || working} onClick={go} className={`${primary} mt-3`}>{working ? "Optimisation…" : s?.at ? "Réoptimiser" : "Optimiser mon site pour Google"}</button>
      {msg && <p className="mt-2 text-xs text-muted" role="status">{msg}</p>}
      {tips.length > 0 && <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{tips.map((t) => <li key={t}>{t}</li>)}</ol>}
    </Card>
  );
}

/* ---------- Page « lien en bio » ---------- */

function useSlug(id: string) {
  const [slug, setSlug] = useState<string | null>(null);
  useEffect(() => {
    createClient().from("sites").select("slug, status").eq("id", id).maybeSingle()
      .then(({ data }) => setSlug(data?.status === "en_ligne" ? data.slug : null));
  }, [id]);
  return slug;
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-3 flex items-center gap-2">
      <a href={url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate rounded-xl bg-white/5 px-3 py-2 text-sm text-clic underline">{url.replace(/^https?:\/\//, "")}</a>
      <button type="button" onClick={() => { navigator.clipboard.writeText(url); setCopied(true); }} className={ghost}>{copied ? "Copié ✓" : "Copier"}</button>
    </div>
  );
}

function LinksCard({ id, team }: P) {
  const slug = useSlug(id);
  return (
    <Card option="lienBio" team={team} title="Page « lien en bio » Instagram et TikTok"
      text="Une page à vos couleurs avec tous vos boutons : réserver, la carte, l'itinéraire, appeler, WhatsApp. Collez ce lien dans la bio de votre Instagram et de votre TikTok.">
      {slug ? <CopyLink url={`${window.location.origin}/s/${slug}/liens`} /> : <Muted>Disponible dès que votre site est en ligne.</Muted>}
    </Card>
  );
}

/* ---------- Privatisation et groupes ---------- */

function GroupsCard({ content, busy, save, team }: P) {
  const g = { enabled: false, min: 10, text: "", ...content.groups };
  const [min, setMin] = useState(g.min);
  const [text, setText] = useState(g.text || "Anniversaires, repas d'entreprise, privatisation de la salle : parlons-en.");
  return (
    <Card option="groupes" team={team} hot={g.enabled} title="Privatisation et groupes"
      text="Un encadré « Privatisation et groupes » sur votre site : le client indique la date, le nombre de personnes et l'occasion. Vous recevez la demande et le rappelez avec un devis.">
      <label className="mt-3 flex items-center gap-2 text-sm">À partir de <input type="number" min={2} max={500} value={min} onChange={(e) => setMin(Math.max(2, Number(e.target.value) || 2))} className={`${input} w-24`} /> personnes</label>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} className={`${input} mt-2`} />
      <Row><span className="text-sm">{g.enabled ? "Affiché sur le site" : "Afficher sur le site"}</span>
        <Toggle on={g.enabled} label="Groupes" disabled={busy} onClick={() => save({ groups: { enabled: !g.enabled, min, text: text.trim() } }, g.enabled ? "Encadré retiré." : "Privatisation et groupes en ligne ✓")} /></Row>
    </Card>
  );
}

/* ---------- Happy hour ---------- */

function HappyCard({ content, busy, save, team }: P) {
  const h0 = { enabled: false, text: "", days: [1, 2, 3, 4, 5], from: "17:00", to: "19:00", ...content.happy };
  const [h, setH] = useState(h0);
  return (
    <Card option="happy" team={team} hot={h0.enabled} title="Happy hour automatique"
      text="Votre promo s'affiche toute seule en haut du site, seulement les bons jours et aux bonnes heures. Plus besoin d'y penser.">
      <input value={h.text} onChange={(e) => setH({ ...h, text: e.target.value })} maxLength={120} placeholder="Ex. Spritz à 5 €, planches -20 %" className={`${input} mt-3`} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {DAYS.map((d, k) => (
          <button key={d} type="button" onClick={() => setH({ ...h, days: h.days.includes(k) ? h.days.filter((x) => x !== k) : [...h.days, k] })}
            className={`rounded-full px-3 py-1 text-xs ${h.days.includes(k) ? "bg-clic text-white" : "border border-line text-muted"}`}>{d}</button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input type="time" value={h.from} onChange={(e) => setH({ ...h, from: e.target.value })} className={input} aria-label="De" />
        <input type="time" value={h.to} onChange={(e) => setH({ ...h, to: e.target.value })} className={input} aria-label="À" />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !h.text.trim() || !h.days.length} onClick={() => save({ happy: { ...h, enabled: true, text: h.text.trim() } }, "Happy hour programmée ✓")} className={primary}>Programmer</button>
        {h0.enabled && <button type="button" disabled={busy} onClick={() => save({ happy: { ...h, enabled: false } }, "Happy hour arrêtée.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Arrêter</button>}
      </div>
    </Card>
  );
}

/* ---------- Écran en vitrine ---------- */

function ScreenCard({ id, content, busy, save, team }: P) {
  const on = content.screen?.enabled ?? false;
  const slug = useSlug(id);
  return (
    <Card option="ecran" team={team} hot={on} title="Écran en vitrine"
      text="Votre menu du jour, votre carte, vos offres et vos soirées défilent en grand sur une télé dans la boutique ou en vitrine. Tout se met à jour tout seul.">
      <Row><span className="text-sm">{on ? "Activé" : "Activer"}</span>
        <Toggle on={on} label="Écran" disabled={busy} onClick={() => save({ screen: { enabled: !on } }, on ? "Écran arrêté." : "Écran en vitrine activé ✓")} /></Row>
      {on && slug && <><CopyLink url={`${window.location.origin}/s/${slug}/ecran`} /><Muted>Ouvrez ce lien sur la télé (navigateur de la télé, ou une petite clé HDMI à 30 €), en plein écran.</Muted></>}
    </Card>
  );
}

/* ---------- Avis privé de satisfaction ---------- */

type Fb = { id: string; stars: number; text: string; contact: string; created_at: string };

function FeedbackCard({ id, content, busy, save, team }: P) {
  const on = content.feedback?.enabled ?? false;
  const slug = useSlug(id);
  const [list, setList] = useState<Fb[]>([]);
  useEffect(() => {
    if (!on) return;
    createClient().from("site_feedback").select("id, stars, text, contact, created_at").eq("site_id", id).order("created_at", { ascending: false }).limit(30)
      .then(({ data }) => setList((data ?? []) as Fb[]));
  }, [id, on]);
  const avg = list.length ? (list.reduce((a, f) => a + f.stars, 0) / list.length).toFixed(1) : "";
  return (
    <Card option="satisfaction" team={team} hot={on} title="Avis privé de satisfaction"
      text="Un code à scanner sur les tables : vos clients vous notent en 10 secondes. Vous êtes prévenu tout de suite d'une mauvaise note, et vous pouvez rattraper le client avant qu'il parte fâché.">
      <Row><span className="text-sm">{on ? "Activé" : "Activer"}</span>
        <Toggle on={on} label="Avis privé" disabled={busy} onClick={() => save({ feedback: { enabled: !on } }, on ? "Avis privé arrêté." : "Avis privé activé ✓")} /></Row>
      {on && slug && <CopyLink url={`${window.location.origin}/s/${slug}/note`} />}
      {on && <Muted>Imprimez ce lien en code à scanner (bouton « QR code » plus haut, ou n&apos;importe quel générateur). Tout le monde se voit aussi proposer de laisser un avis Google.</Muted>}
      {list.length > 0 && (
        <div className="mt-3">
          <p className="text-sm">Moyenne : <b className="text-clic">{avg} ★</b> sur {list.length} avis</p>
          <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
            {list.map((f) => (
              <li key={f.id} className={`rounded-xl border p-2 text-sm ${f.stars <= 3 ? "border-red-400/40" : "border-line"}`}>
                <span className="text-clic">{"★".repeat(f.stars)}</span> <span className="text-[11px] text-muted">{new Date(f.created_at).toLocaleDateString("fr-FR")}</span>
                {f.text && <p className="mt-1">{f.text}</p>}
                {f.contact && <p className="mt-1 text-xs text-muted">Contact : {f.contact}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

/* ---------- Abonnements ---------- */

type Plan = NonNullable<SiteContent["plans"]>["items"][number];

function PlansCard({ content, busy, save, team }: P) {
  const on = content.plans?.enabled ?? false;
  const [items, setItems] = useState<Plan[]>(content.plans?.items.length ? content.plans.items : [{ name: "Le pain du matin", price: "25 €", rhythm: "par mois", text: "Une baguette tradition chaque matin, à retirer en boutique." }]);
  const set = (k: number, patch: Partial<Plan>) => setItems((l) => l.map((x, i) => (i === k ? { ...x, ...patch } : x)));
  const valid = items.filter((x) => x.name.trim() && x.price.trim());
  return (
    <Card option="abonnements" team={team} hot={on} title="Abonnements clients"
      text="Panier de la semaine, pain du matin, café à volonté, forfait coupe… Vos clients s'abonnent depuis le site : un revenu régulier chaque mois.">
      {items.map((x, k) => (
        <div key={k} className="mt-3 space-y-2 rounded-xl border border-line p-3">
          <input value={x.name} onChange={(e) => set(k, { name: e.target.value })} maxLength={60} placeholder="Nom de la formule" className={input} />
          <div className="grid grid-cols-2 gap-2">
            <input value={x.price} onChange={(e) => set(k, { price: e.target.value })} maxLength={20} placeholder="25 €" className={input} />
            <input value={x.rhythm} onChange={(e) => set(k, { rhythm: e.target.value })} maxLength={30} placeholder="par mois" className={input} />
          </div>
          <input value={x.text} onChange={(e) => set(k, { text: e.target.value })} maxLength={200} placeholder="Ce qui est compris" className={input} />
          {items.length > 1 && <button type="button" onClick={() => setItems((l) => l.filter((_, i) => i !== k))} className="text-xs text-muted underline">Retirer</button>}
        </div>
      ))}
      {items.length < 6 && <button type="button" onClick={() => setItems((l) => [...l, { name: "", price: "", rhythm: "par mois", text: "" }])} className={`${ghost} mt-2`}>+ Une formule</button>}
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !valid.length} onClick={() => save({ plans: { enabled: true, items: valid } }, "Abonnements en ligne ✓")} className={primary}>{on ? "Mettre à jour" : "Proposer les abonnements"}</button>
        {on && <button type="button" disabled={busy} onClick={() => save({ plans: { enabled: false, items: valid } }, "Abonnements retirés.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Retirer</button>}
      </div>
      <Muted>Les demandes d&apos;abonnement arrivent dans « Réservations ». Le prélèvement automatique chaque mois s&apos;activera avec votre compte Stripe (2 % pour SiteClic).</Muted>
    </Card>
  );
}

/* ---------- Gîte et chambres d'hôtes ---------- */

type Room = NonNullable<SiteContent["stay"]>["rooms"][number];

function StayCard({ content, busy, save, team }: P) {
  const on = content.stay?.enabled ?? false;
  const [rooms, setRooms] = useState<Room[]>(content.stay?.rooms.length ? content.stay.rooms : [{ name: "Chambre Lavande", price: "95 €", guests: 2 }]);
  const [minNights, setMin] = useState(content.stay?.minNights ?? 2);
  const [text, setText] = useState(content.stay?.text ?? "");
  const set = (k: number, patch: Partial<Room>) => setRooms((l) => l.map((x, i) => (i === k ? { ...x, ...patch } : x)));
  const valid = rooms.filter((r) => r.name.trim());
  const body = (enabled: boolean) => ({ stay: { enabled, rooms: valid, minNights, text: text.trim() } });
  return (
    <Card option="gite" team={team} hot={on} title="Gîte et chambres d'hôtes"
      text="Vos chambres ou logements sur le site, avec le prix par nuit. Le voyageur choisit ses dates d'arrivée et de départ. Les nuits que vous confirmez s'affichent comme déjà prises.">
      {rooms.map((r, k) => (
        <div key={k} className="mt-2 grid grid-cols-[1fr_90px_60px_auto] gap-2">
          <input value={r.name} onChange={(e) => set(k, { name: e.target.value })} maxLength={60} placeholder="Nom" className={input} />
          <input value={r.price} onChange={(e) => set(k, { price: e.target.value })} maxLength={20} placeholder="95 €" className={input} />
          <input type="number" min={1} max={30} value={r.guests} onChange={(e) => set(k, { guests: Math.max(1, Number(e.target.value) || 1) })} className={input} aria-label="Personnes" />
          <button type="button" onClick={() => setRooms((l) => l.filter((_, i) => i !== k))} className="px-2 text-muted" aria-label="Retirer">×</button>
        </div>
      ))}
      {rooms.length < 10 && <button type="button" onClick={() => setRooms((l) => [...l, { name: "", price: "", guests: 2 }])} className={`${ghost} mt-2`}>+ Un logement</button>}
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="number" min={1} max={30} value={minNights} onChange={(e) => setMin(Math.max(1, Number(e.target.value) || 1))} className={`${input} w-20`} /> nuits minimum</label>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Petit mot (petit-déjeuner compris, piscine…)" className={`${input} mt-2`} />
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !valid.length} onClick={() => save(body(true), "Séjours en ligne ✓")} className={primary}>{on ? "Mettre à jour" : "Ouvrir les réservations"}</button>
        {on && <button type="button" disabled={busy} onClick={() => save(body(false), "Séjours retirés.")} className="shrink-0 text-sm text-muted underline underline-offset-4">Fermer</button>}
      </div>
    </Card>
  );
}

/* ---------- Demandes de devis (artisans) ---------- */

function QuoteCard({ content, busy, save, team }: P) {
  const on = content.quote?.enabled ?? false;
  const [services, setServices] = useState((content.quote?.services ?? []).join(", "));
  const [zone, setZone] = useState(content.quote?.zone ?? "");
  const body = (enabled: boolean) => ({ quote: { enabled, services: services.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12), zone: zone.trim() } });
  return (
    <Card option="devis" team={team} hot={on} title="Demandes de devis avec photos"
      text="Pour les artisans (plombier, électricien, peintre, garage…) : le client décrit son besoin et envoie jusqu'à 3 photos. Dans « Réservations », l'IA vous prépare un brouillon de devis en un geste.">
      <input value={services} onChange={(e) => setServices(e.target.value)} maxLength={600} placeholder="Types de travaux, séparés par des virgules" className={`${input} mt-3`} />
      <input value={zone} onChange={(e) => setZone(e.target.value)} maxLength={120} placeholder="Secteur (ex. Bandol, Sanary et 20 km autour)" className={`${input} mt-2`} />
      <Row><span className="text-sm">{on ? "Affiché sur le site" : "Afficher sur le site"}</span>
        <Toggle on={on} label="Devis" disabled={busy} onClick={() => save(body(!on), on ? "Devis retirés." : "Demandes de devis en ligne ✓")} /></Row>
      {on && <button type="button" disabled={busy} onClick={() => save(body(true), "Devis mis à jour ✓")} className={`${ghost} mt-2`}>Enregistrer les changements</button>}
    </Card>
  );
}

/* ---------- Accès employé ---------- */

function StaffCard({ id, team }: P) {
  const [list, setList] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const db = createClient();
  useEffect(() => {
    createClient().from("site_staff").select("email").eq("site_id", id).then(({ data }) => setList((data ?? []).map((r) => r.email as string)));
  }, [id]);
  async function add() {
    const e = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return setMsg("Cet e-mail ne semble pas valide.");
    const { error } = await db.from("site_staff").insert({ site_id: id, email: e });
    if (error) return setMsg("Ajout impossible (texte SQL 23 pas encore passé ?).");
    setList((l) => [...new Set([...l, e])]);
    setEmail("");
    setMsg(`${e} peut maintenant changer le menu du jour : il crée son compte SiteClic avec cet e-mail, puis « Mon espace employé ».`);
  }
  async function remove(e: string) {
    await db.from("site_staff").delete().eq("site_id", id).eq("email", e);
    setList((l) => l.filter((x) => x !== e));
  }
  return (
    <Card option="employe" team={team} hot={list.length > 0} title="Accès employé"
      text="Un serveur ou un vendeur peut changer le menu du jour, l'annonce et l'happy hour depuis son propre téléphone, sans toucher au reste du site.">
      <div className="mt-3 flex gap-2">
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" maxLength={120} placeholder="E-mail de l'employé" className={input} />
        <button type="button" onClick={add} className={ghost}>Ajouter</button>
      </div>
      {msg && <p className="mt-2 text-xs text-muted">{msg}</p>}
      {list.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm">
          {list.map((e) => <li key={e} className="flex items-center justify-between gap-2"><span className="truncate">{e}</span><button type="button" onClick={() => remove(e)} className="text-xs text-muted underline">Retirer</button></li>)}
        </ul>
      )}
    </Card>
  );
}

/* ---------- Standard téléphonique IA ---------- */

function PhoneCard({ id, content, busy, save, team, onSaved }: P) {
  const ph = { enabled: false, number: "", greeting: "", ...content.phoneAi };
  const [greeting, setGreeting] = useState(ph.greeting || `Bonjour, ${content.brand.name}, je vous écoute.`);
  const [num, setNum] = useState(ph.number);
  const [msg, setMsg] = useState("");
  async function setNumber() {
    const { ok, d } = await post(`/api/sites/${id}/standard`, { number: num.trim() });
    if (ok && d.content) { onSaved(d.content); setMsg("Numéro attribué ✓"); } else setMsg(d.error || "Impossible.");
  }
  return (
    <div className="rounded-2xl border border-clic/50 bg-card p-4">
      <Badge id="telephone" team={team} />
      <p className="mt-2 font-medium">Standard téléphonique IA</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">Une voix naturelle répond aux appels quand vous êtes occupé ou fermé : horaires, carte, et elle prend les réservations. Vous renvoyez votre ligne vers votre numéro SiteClic. 200 minutes par mois.</p>
      {ph.number ? (
        <p className="mt-3 rounded-xl bg-emerald-400/10 px-3 py-2 text-sm text-emerald-300">Votre numéro SiteClic : <b>{ph.number}</b>. Renvoyez votre ligne dessus (réglage « renvoi d&apos;appel » de votre box ou de votre téléphone).</p>
      ) : (
        <p className="mt-3 rounded-xl bg-white/5 px-3 py-2 text-sm">Demandez l&apos;option : on vous attribue votre numéro sous 48 h.</p>
      )}
      <input value={greeting} onChange={(e) => setGreeting(e.target.value)} maxLength={200} className={`${input} mt-3`} aria-label="Phrase d'accueil" />
      <Row><span className="text-sm">{ph.enabled ? "Le standard répond" : "Activer le standard"}</span>
        <Toggle on={ph.enabled} label="Standard IA" disabled={busy} onClick={() => save({ phoneAi: { enabled: !ph.enabled, greeting: greeting.trim() } }, ph.enabled ? "Standard coupé." : "Standard IA activé ✓")} /></Row>
      {team && (
        <div className="mt-3 flex gap-2">
          <input value={num} onChange={(e) => setNum(e.target.value)} maxLength={30} placeholder="+33…" className={input} aria-label="Numéro Twilio" />
          <button type="button" onClick={setNumber} className={ghost}>Attribuer</button>
        </div>
      )}
      {msg && <p className="mt-2 text-xs text-muted">{msg}</p>}
    </div>
  );
}
