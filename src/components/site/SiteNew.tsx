"use client";

import { PhoneWhy } from "./PhoneWhy";
import { useEffect, useMemo, useRef, useState } from "react";
import { friendlyError } from "@/lib/errors";
import type { SiteContent } from "@/lib/site/schema";
import { usePrefixOpener } from "./SiteOptions";

/* Nouvelles options du 04/12/2026, côté visiteur : happy hour, roue de la chance, anniversaire,
   demandes (gâteau, groupe, séjour, devis, abonnement). */

const preview = (slug?: string) => !slug || slug.startsWith("exemple-");
const pick = (lang?: string) => (fr: string, en: string) => (lang && lang !== "fr" ? en : fr);
const parisNow = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { day, min: Number(p.hour) * 60 + Number(p.minute) };
};
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const isoDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + offset * 86400000));
/** Jury-500 n°363 */
const plusDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/* ---------- Happy hour : bandeau qui s'allume tout seul aux bonnes heures ---------- */

type Happy = NonNullable<SiteContent["happy"]>;

export function HappyBanner({ happy, label, lang }: { happy: Happy; label: string; lang?: string }) {
  const L = pick(lang);
  const [state, setState] = useState<"on" | "off" | null>(null);
  useEffect(() => {
    const tick = () => {
      const { day, min } = parisNow();
      const from = toMin(happy.from), to = toMin(happy.to);
      const inside = to > from ? min >= from && min < to : min >= from || min < to;
      setState(happy.days.includes(day) && inside ? "on" : "off");
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [happy]);
  if (state !== "on") return null;
  return (
    <div className="s-happy" role="status">
      <span className="s-live" aria-hidden /><b>{label}</b> {happy.text}
      <small>{L(`jusqu'à ${happy.to.replace(":", "h")}`, `until ${happy.to}`)}</small>
    </div>
  );
}

/* ---------- Roue de la chance ---------- */

export function WheelGame({ slug, brand, prizes, lang }: { slug?: string; brand: string; prizes: string[]; lang?: string }) {
  const L = pick(lang);
  const [angle, setAngle] = useState(0);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState("");
  const [error, setError] = useState("");
  const n = prizes.length;
  const slice = 360 / n;
  const colors = ["var(--accent)", "var(--surface)"];
  const gradient = `conic-gradient(${prizes.map((_, k) => `${colors[k % 2]} ${k * slice}deg ${(k + 1) * slice}deg`).join(", ")})`;

  async function spin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    let index: number;
    if (preview(slug)) index = Math.floor(Math.random() * n);
    else {
      setBusy(true);
      try {
        const res = await fetch("/api/roue", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, email: String(f.get("email") ?? ""), consent: f.get("consent") === "on" }) });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d.error || L("Le jeu n'est pas disponible.", "The game isn't available."));
        index = d.index;
      } catch (err) {
        setError(friendlyError(err, L("Le jeu n'est pas disponible.", "The game isn't available.")));
        setBusy(false);
        return;
      }
    }
    setBusy(true);
    // La part gagnante s'arrête sous la flèche (en haut), après 5 tours.
    const target = 360 * 5 + (360 - (index * slice + slice / 2));
    setAngle(target);
    setTimeout(() => { setWon(prizes[index]); setBusy(false); }, 4200);
  }

  return (
    <div className="s-wheel-wrap">
      <div className="s-wheel-box">
        <span className="s-wheel-pin" aria-hidden />
        <div className="s-wheel" style={{ background: gradient, transform: `rotate(${angle}deg)` }}>
          {prizes.map((p, k) => (
            <span key={k} className="s-wheel-label" style={{ transform: `rotate(${k * slice + slice / 2}deg)` }}><i>{p}</i></span>
          ))}
        </div>
      </div>
      {won ? (
        <div className="s-wheel-won" role="status">
          <p className="s-eyebrow">{L("Gagné !", "You won!")}</p>
          <p className="s-display s-h2">{won}</p>
          <p className="s-modal-note">{L(`Montrez cet écran chez ${brand} pour en profiter.`, `Show this screen at ${brand} to enjoy it.`)}</p>
        </div>
      ) : (
        <form className="s-news-form" onSubmit={spin}>
          <div className="s-news-row">
            <input name="email" type="email" required maxLength={120} placeholder={L("Votre e-mail", "Your e-mail")} aria-label="E-mail" autoComplete="email" />
            <button className="s-btn" disabled={busy}>{busy ? "…" : L("Tourner la roue", "Spin the wheel")}</button>
          </div>
          <label className="s-news-consent"><input type="checkbox" name="consent" required /> {L(`J'accepte de recevoir les nouvelles et offres de ${brand}. Un seul essai par personne.`, `I agree to receive news and offers from ${brand}. One try per person.`)}</label>
          {error && <p className="s-modal-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  );
}

/* ---------- Cadeau d'anniversaire ---------- */

export function BirthdayForm({ slug, brand, lang }: { slug?: string; brand: string; lang?: string }) {
  const L = pick(lang);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const months = lang && lang !== "fr"
    ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
    : ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const birthday = `${String(f.get("month")).padStart(2, "0")}-${String(f.get("day")).padStart(2, "0")}`;
    setError("");
    if (preview(slug)) return setDone(L("Ceci est un aperçu : une fois le site en ligne, l'inscription sera enregistrée.", "This is a preview."));
    setBusy(true);
    try {
      const res = await fetch("/api/anniversaire", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, contact: String(f.get("email") ?? ""), birthday, consent: f.get("consent") === "on" }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || L("Inscription impossible.", "Sign-up failed."));
      setDone(L(`C'est noté ! ${brand} vous enverra un petit cadeau le jour J.`, `Noted! ${brand} will send you a little gift on the day.`));
    } catch (err) {
      setError(friendlyError(err, L("Inscription impossible.", "Sign-up failed.")));
    } finally {
      setBusy(false);
    }
  }
  if (done) return <p className="s-news-done s-display" role="status">{done}</p>;
  return (
    <form className="s-news-form" onSubmit={submit}>
      <div className="s-news-row s-bday-row">
        <select name="day" required aria-label={L("Jour", "Day")} defaultValue="">
          <option value="" disabled>{L("Jour", "Day")}</option>
          {Array.from({ length: 31 }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
        </select>
        <select name="month" required aria-label={L("Mois", "Month")} defaultValue="">
          <option value="" disabled>{L("Mois", "Month")}</option>
          {months.map((m, k) => <option key={m} value={k + 1}>{m}</option>)}
        </select>
      </div>
      <div className="s-news-row">
        <input name="email" type="email" required maxLength={120} placeholder={L("Votre e-mail", "Your e-mail")} aria-label="E-mail" autoComplete="email" />
        <button className="s-btn" disabled={busy}>{busy ? "…" : L("C'est noté", "Count me in")}</button>
      </div>
      <label className="s-news-consent"><input type="checkbox" name="consent" required /> {L(`J'accepte de recevoir un e-mail de ${brand} pour mon anniversaire (et ses nouvelles). Désinscription à tout moment.`, `I agree to receive a birthday e-mail from ${brand}. Unsubscribe at any time.`)}</label>
      {error && <p className="s-modal-error" role="alert">{error}</p>}
    </form>
  );
}

/* ---------- Demandes : gâteau, groupe, séjour, devis, abonnement ---------- */

type Kind = "gateau" | "groupe" | "sejour" | "devis" | "abonnement" | "entreprise";

export function RequestDialog({ slug, brand, content, lang }: { slug?: string; brand: string; content: SiteContent; lang?: string }) {
  const L = pick(lang);
  const [key, setKey] = usePrefixOpener("#demande-");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [people, setPeople] = useState(2);
  // Jury-500 n°363 : le départ commence au lendemain de l'arrivée (et au nombre de nuits minimum).
  const [arrive, setArrive] = useState("");
  const [busyNights, setBusyNights] = useState<{ room: string; day: string; day_end: string }[]>([]);
  const ref = useRef<HTMLFormElement>(null);
  const [kind, sub] = (key ?? "").split(":") as [Kind | "", string | undefined];
  const close = () => { setKey(null); setDone(""); setError(""); };

  useEffect(() => {
    if (kind !== "sejour" || preview(slug)) return;
    fetch(`/api/demande?slug=${slug}`).then((r) => r.json()).then((d) => setBusyNights(d.busy ?? [])).catch(() => {});
  }, [kind, slug]);

  const cakes = content.cakes, groups = content.groups, stay = content.stay, quote = content.quote, plans = content.plans, business = content.business;
  const minCakeDay = isoDay(cakes?.leadDays ?? 0);
  const title = useMemo(() => ({
    gateau: L("Commander un gâteau", "Order a cake"),
    groupe: L("Privatisation et groupes", "Groups and private hire"),
    sejour: L("Réserver votre séjour", "Book your stay"),
    devis: L("Demander un devis", "Ask for a quote"),
    abonnement: L("Je m'abonne", "Subscribe"),
    entreprise: L("Commande pour votre entreprise", "Order for your company"),
  }), [L]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!kind) return;
    const f = new FormData(e.currentTarget);
    f.set("slug", slug ?? "");
    f.set("kind", kind);
    f.set("people", String(kind === "groupe" ? Math.max(people, groups?.min ?? 1) : kind === "entreprise" ? Math.max(people, business?.min ?? 1) : people));
    // Gâteau : on range taille, parfum et texte à écrire dans « service » et « message ».
    if (kind === "gateau") {
      f.set("service", [f.get("size"), f.get("flavor")].filter(Boolean).join(" · "));
      f.set("message", [f.get("inscription") ? `Texte sur le gâteau : « ${f.get("inscription")} »` : "", String(f.get("message") ?? "")].filter(Boolean).join(" · "));
    }
    if (kind === "groupe") f.set("service", String(f.get("occasion") ?? ""));
    if (kind === "sejour") f.set("service", String(f.get("room") ?? ""));
    if (kind === "devis") f.set("service", String(f.get("job") ?? ""));
    if (kind === "abonnement") f.set("service", sub ?? String(f.get("plan") ?? ""));
    if (kind === "entreprise") {
      f.set("service", [f.get("company"), f.get("what")].filter(Boolean).join(" · "));
      f.set("message", [
        f.get("where") ? `${L("Livraison", "Delivery")} : ${f.get("where")}` : L("Retrait sur place", "Pickup"),
        f.get("siret") ? `SIRET : ${f.get("siret")}` : "",
        f.get("invoice") === "on" ? L("Facture demandée", "Invoice requested") : "",
        String(f.get("message") ?? ""),
      ].filter(Boolean).join(" · "));
    }
    setError("");
    if (preview(slug)) return setDone(L(`Ceci est un aperçu : une fois le site en ligne, ${brand} recevra cette demande.`, `This is a preview: once the site is live, ${brand} will receive this request.`));
    setBusy(true);
    try {
      const res = await fetch("/api/demande", { method: "POST", body: f });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || L("La demande n'est pas passée.", "Your request didn't go through."));
      setDone(L(`Merci ${String(f.get("name")).split(" ")[0]} ! Votre demande est bien envoyée. ${brand} vous recontacte très vite pour confirmer.`, `Thank you! Your request has been sent. ${brand} will get back to you shortly.`));
    } catch (err) {
      setError(friendlyError(err, L("La demande n'est pas passée.", "Your request didn't go through.")));
    } finally {
      setBusy(false);
    }
  }

  const open = kind && ({ gateau: cakes, groupe: groups, sejour: stay, devis: quote, abonnement: plans, entreprise: business } as const)[kind]?.enabled;
  if (!open) return null;
  return (
    <div className="s-modal" role="dialog" aria-modal="true" aria-label={title[kind]} onClick={close}>
      <div className="s-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="s-modal-close" onClick={close} aria-label={L("Fermer", "Close")}>×</button>
        {done ? (
          <div className="s-modal-done">
            <p className="s-display s-modal-title">{done}</p>
            <button type="button" className="s-btn" onClick={close}>{L("Fermer", "Close")}</button>
          </div>
        ) : (
          <form ref={ref} onSubmit={submit}>
            <p className="s-eyebrow">{brand}</p>
            <h2 className="s-display s-modal-title">{title[kind]}</h2>

            {kind === "gateau" && cakes && (
              <>
                {cakes.text && <p className="s-modal-note">{cakes.text}</p>}
                {cakes.sizes.length > 0 && (
                  <label className="s-field"><span>{L("Taille", "Size")}</span>
                    <select name="size" required>{cakes.sizes.map((s) => <option key={s.label} value={`${s.label}${s.price ? ` (${s.price})` : ""}`}>{s.label}{s.price ? ` · ${s.price}` : ""}</option>)}</select>
                  </label>
                )}
                {cakes.flavors.length > 0 && (
                  <label className="s-field"><span>{L("Parfum", "Flavour")}</span>
                    <select name="flavor" required>{cakes.flavors.map((f) => <option key={f}>{f}</option>)}</select>
                  </label>
                )}
                <label className="s-field"><span>{L("Texte écrit sur le gâteau", "Writing on the cake")} <em>{L("(facultatif)", "(optional)")}</em></span><input name="inscription" maxLength={60} placeholder={L("Joyeux anniversaire Léa", "Happy birthday Lea")} /></label>
                <div className="s-field-row">
                  <label className="s-field"><span>{L("Date de retrait", "Pickup date")}</span><input name="day" type="date" required min={minCakeDay} defaultValue={minCakeDay} /></label>
                  <label className="s-field"><span>{L("Heure", "Time")}</span><input name="time" type="time" defaultValue="11:00" /></label>
                </div>
              </>
            )}

            {kind === "groupe" && groups && (
              <>
                {groups.text && <p className="s-modal-note">{groups.text}</p>}
                <label className="s-field"><span>{L("L'occasion", "The occasion")}</span>
                  <select name="occasion">{[L("Anniversaire", "Birthday"), L("Repas d'entreprise", "Company meal"), L("Mariage, baptême", "Wedding, christening"), L("Privatisation complète", "Full private hire"), L("Autre", "Other")].map((o) => <option key={o}>{o}</option>)}</select>
                </label>
                <div className="s-field-row">
                  <label className="s-field"><span>{L("Date", "Date")}</span><input name="day" type="date" required min={isoDay()} /></label>
                  <label className="s-field"><span>{L("Personnes", "Guests")}</span><input type="number" min={groups.min} max={500} value={Math.max(people, groups.min)} onChange={(e) => setPeople(Number(e.target.value) || groups.min)} /></label>
                </div>
              </>
            )}

            {kind === "sejour" && stay && (
              <>
                {stay.text && <p className="s-modal-note">{stay.text}</p>}
                {stay.rooms.length > 0 && (
                  <label className="s-field"><span>{L("Chambre ou logement", "Room")}</span>
                    <select name="room" defaultValue={sub}>{stay.rooms.map((r) => <option key={r.name} value={r.name}>{r.name}{r.price ? ` · ${r.price} ${L("la nuit", "per night")}` : ""}</option>)}</select>
                  </label>
                )}
                <div className="s-field-row">
                  <label className="s-field"><span>{L("Arrivée", "Check-in")}</span><input name="day" type="date" required min={isoDay()} value={arrive} onChange={(e) => setArrive(e.target.value)} /></label>
                  <label className="s-field"><span>{L("Départ", "Check-out")}</span><input name="dayEnd" type="date" required key={arrive}
                    min={arrive ? plusDays(arrive, Math.max(1, stay.minNights)) : isoDay(Math.max(1, stay.minNights))} /></label>
                </div>
                <label className="s-field"><span>{L("Voyageurs", "Guests")}</span><input type="number" min={1} max={30} value={people} onChange={(e) => setPeople(Number(e.target.value) || 1)} /></label>
                {stay.minNights > 1 && <p className="s-modal-note">{L(`${stay.minNights} nuits minimum.`, `${stay.minNights} nights minimum.`)}</p>}
                {busyNights.length > 0 && (
                  <p className="s-modal-note">{L("Déjà réservé : ", "Already booked: ")}{busyNights.map((b) => `${b.room ? `${b.room} ` : ""}${b.day.slice(8, 10)}/${b.day.slice(5, 7)} → ${b.day_end.slice(8, 10)}/${b.day_end.slice(5, 7)}`).join(" · ")}</p>
                )}
              </>
            )}

            {kind === "devis" && quote && (
              <>
                {quote.zone && <p className="s-modal-note">{L("Secteur : ", "Area: ")}{quote.zone}</p>}
                {quote.services.length > 0 && (
                  <label className="s-field"><span>{L("Type de travaux", "Type of work")}</span>
                    <select name="job">{quote.services.map((s) => <option key={s}>{s}</option>)}</select>
                  </label>
                )}
                <label className="s-field"><span>{L("Photos", "Photos")} <em>{L("(3 au maximum, facultatif)", "(up to 3, optional)")}</em></span><input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
                <label className="s-field"><span>{L("Pour quand ?", "When?")} <em>{L("(facultatif)", "(optional)")}</em></span><input name="day" type="date" min={isoDay()} /></label>
              </>
            )}

            {kind === "abonnement" && plans && (
              <>
                {!sub && (
                  <label className="s-field"><span>{L("Formule", "Plan")}</span>
                    <select name="plan">{plans.items.map((p) => <option key={p.name} value={`${p.name} · ${p.price} ${p.rhythm}`}>{p.name} · {p.price} {p.rhythm}</option>)}</select>
                  </label>
                )}
                {sub && <p className="s-modal-note">{sub}</p>}
                <label className="s-field"><span>{L("À partir du", "Starting")}</span><input name="day" type="date" min={isoDay()} defaultValue={isoDay(1)} /></label>
              </>
            )}

            {kind === "entreprise" && business && (
              <>
                {business.text && <p className="s-modal-note">{business.text}</p>}
                <label className="s-field"><span>{L("Entreprise", "Company")}</span><input name="company" required maxLength={80} autoComplete="organization" /></label>
                <label className="s-field"><span>{L("Ce que vous souhaitez", "What you need")}</span>
                  <select name="what">{[L("Plateaux repas", "Lunch boxes"), L("Petit-déjeuner", "Breakfast"), L("Buffet", "Buffet"), L("Apéritif, cocktail", "Drinks reception"), L("Autre", "Other")].map((o) => <option key={o}>{o}</option>)}</select>
                </label>
                <div className="s-field-row">
                  <label className="s-field"><span>{L("Date", "Date")}</span><input name="day" type="date" required min={isoDay(1)} defaultValue={isoDay(1)} /></label>
                  <label className="s-field"><span>{L("Heure", "Time")}</span><input name="time" type="time" defaultValue="12:00" /></label>
                </div>
                <label className="s-field"><span>{L("Nombre de personnes", "Number of people")}</span><input type="number" min={business.min} max={500} value={Math.max(people, business.min)} onChange={(e) => setPeople(Number(e.target.value) || business.min)} /></label>
                {business.delivery && <label className="s-field"><span>{L("Adresse de livraison", "Delivery address")} <em>{L("(vide = retrait sur place)", "(empty = pickup)")}</em></span><input name="where" maxLength={200} autoComplete="street-address" /></label>}
                <label className="s-field"><span>SIRET <em>{L("(facultatif, pour la facture)", "(optional)")}</em></span><input name="siret" maxLength={20} inputMode="numeric" /></label>
                <label className="s-news-consent"><input type="checkbox" name="invoice" defaultChecked /> {L("Je souhaite une facture au nom de l'entreprise", "I need an invoice for the company")}</label>
              </>
            )}

            <div className="s-field-row">
              <label className="s-field"><span>{L("Nom", "Name")}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
              <label className="s-field"><span>{L("Téléphone", "Phone")}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /><PhoneWhy lang={lang} /></label>
            </div>
            <label className="s-field"><span>E-mail <em>{L("(facultatif)", "(optional)")}</em></span><input name="email" type="email" autoComplete="email" maxLength={120} /></label>
            <label className="s-field"><span>{kind === "devis" ? L("Décrivez votre besoin", "Describe what you need") : L("Message", "Message")} {kind !== "devis" && <em>{L("(facultatif)", "(optional)")}</em>}</span>
              <textarea name="message" rows={kind === "devis" ? 4 : 2} maxLength={1200} required={kind === "devis"} />
            </label>
            {kind === "gateau" && cakes && cakes.deposit > 0 && <p className="s-modal-note">{L(`Un acompte de ${cakes.deposit} % vous sera demandé pour confirmer la commande.`, `A ${cakes.deposit}% deposit will be asked to confirm the order.`)}</p>}
            {error && <p className="s-modal-error" role="alert">{error}</p>}
            <button className="s-btn s-btn-full" disabled={busy}>{busy ? L("Envoi…", "Sending…") : L("Envoyer la demande", "Send request")}</button>
            <p className="s-modal-note">{L(`${brand} vous recontacte pour confirmer. Rien n'est payé maintenant.`, `${brand} will get back to you to confirm. Nothing to pay now.`)}</p>
          </form>
        )}
      </div>
    </div>
  );
}

/* ---------- Options du 04/12 (soir) : boîte à idées, visite de la salle ---------- */

export function IdeasBox({ slug, question, choices, lang }: { slug?: string; question: string; choices: string[]; lang?: string }) {
  const L = pick(lang);
  const [choice, setChoice] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (preview(slug)) return setDone(true);
    setBusy(true);
    try {
      const res = await fetch("/api/idees", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, choice, text }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || L("Envoi impossible.", "Couldn't send."));
      setDone(true);
    } catch (err) {
      setError(friendlyError(err, L("Envoi impossible.", "Couldn't send.")));
    } finally {
      setBusy(false);
    }
  }
  if (done) return <p className="s-news-done s-display" role="status">{L("Merci ! Votre avis compte vraiment pour nous.", "Thank you! Your opinion really matters to us.")}</p>;
  return (
    <form className="s-ideas" onSubmit={send}>
      {question && choices.length > 1 && (
        <fieldset className="s-ideas-poll">
          <legend className="s-display">{question}</legend>
          {choices.map((ch) => (
            <label key={ch} className={`s-ideas-choice ${choice === ch ? "on" : ""}`}>
              <input type="radio" name="choice" value={ch} checked={choice === ch} onChange={() => setChoice(ch)} />{ch}
            </label>
          ))}
        </fieldset>
      )}
      <label className="s-field"><span>{L("Une idée, une envie, une remarque ?", "An idea, a wish, a comment?")} <em>{L("(anonyme)", "(anonymous)")}</em></span>
        <textarea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} placeholder={L("Ce serait génial si…", "It would be great if…")} />
      </label>
      {error && <p className="s-modal-error" role="alert">{error}</p>}
      <button className="s-btn" disabled={busy || (!choice && text.trim().length < 2)}>{busy ? "…" : L("Envoyer", "Send")}</button>
    </form>
  );
}

type Room = { name: string; photo: string };

/** Visite de la salle : grande photo qui glisse doucement, et des onglets pour passer d'une pièce à l'autre. */
export function TourViewer({ rooms, lang }: { rooms: Room[]; lang?: string }) {
  const L = pick(lang);
  const [k, setK] = useState(0);
  const [full, setFull] = useState(false);
  const r = rooms[k] ?? rooms[0];
  if (!r) return null;
  const next = () => setK((x) => (x + 1) % rooms.length);
  const prev = () => setK((x) => (x - 1 + rooms.length) % rooms.length);
  const stage = (
    <div className={`s-tour-stage ${full ? "is-full" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={r.photo} src={r.photo} alt={r.name} referrerPolicy="no-referrer" className="s-tour-img" />
      <span className="s-tour-name s-display">{r.name}</span>
      {rooms.length > 1 && <>
        <button type="button" className="s-tour-arrow l" onClick={prev} aria-label={L("Pièce précédente", "Previous")}>‹</button>
        <button type="button" className="s-tour-arrow r" onClick={next} aria-label={L("Pièce suivante", "Next")}>›</button>
      </>}
      <button type="button" className="s-tour-full" onClick={() => setFull(!full)}>{full ? L("Fermer", "Close") : L("Plein écran", "Full screen")}</button>
    </div>
  );
  return (
    <div className="s-tour">
      {full ? <div className="s-modal s-tour-modal" role="dialog" aria-modal="true" aria-label={r.name}>{stage}</div> : stage}
      {rooms.length > 1 && (
        <div className="s-tour-tabs" role="tablist">
          {rooms.map((x, i) => (
            <button key={x.name + i} type="button" role="tab" aria-selected={i === k} onClick={() => setK(i)} className={i === k ? "on" : ""}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.photo} alt={x.name} referrerPolicy="no-referrer" /><span>{x.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
