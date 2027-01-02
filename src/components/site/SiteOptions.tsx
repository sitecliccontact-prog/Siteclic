"use client";

import { PhoneWhy } from "./PhoneWhy";
import { friendlyError } from "@/lib/errors";
import { reasonEn } from "@/lib/site/reason-en";
import { AddToCalendar } from "./AddToCalendar";
import { useEffect, useState } from "react";
import type { SiteContent } from "@/lib/site/schema";
import { dateLong } from "@/lib/site/dates";

/* Options du site : événements à places limitées, candidatures (offres d'emploi), inscription newsletter / SMS. */

type Ev = NonNullable<SiteContent["events"]>[number];
type Job = NonNullable<SiteContent["jobs"]>["items"][number];
const preview = (slug?: string) => !slug || slug.startsWith("exemple-");
type Lang = string;
const pick = (lang: Lang | undefined) => (fr: string, en: string) => ((lang ?? "fr") !== "fr" ? en : fr);

/** Ouvre la fenêtre quand on touche un lien qui commence par le préfixe (ex. #evenement-ab12) et renvoie la suite. */
export function usePrefixOpener(prefix: string) {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    const onClick = (e: Event) => {
      const a = (e.target as HTMLElement).closest(`a[href^="${prefix}"]`);
      if (!a) return;
      e.preventDefault();
      setKey(a.getAttribute("href")!.slice(prefix.length));
    };
    document.addEventListener("click", onClick);
    if (window.location.hash.startsWith(prefix)) setKey(window.location.hash.slice(prefix.length));
    return () => document.removeEventListener("click", onClick);
  }, [prefix]);
  return [key, setKey] as const;
}

/** Places restantes affichées sur les cartes des événements. */
export function EventSeats({ slug, events, lang }: { slug?: string; events: Ev[]; lang?: Lang }) {
  useEffect(() => {
    if (preview(slug) || !events.some((e) => e.seats > 0)) return;
    fetch(`/api/evenement?slug=${slug}`).then((r) => r.json()).then(({ taken }) => {
      for (const ev of events) {
        if (!ev.seats) continue;
        const left = Math.max(0, ev.seats - (taken?.[ev.id] ?? 0));
        document.querySelectorAll<HTMLElement>(`[data-seats="${ev.id}"]`).forEach((el) => {
          el.textContent = (lang ?? "fr") !== "fr" ? (left ? `${left} seat${left > 1 ? "s" : ""} left` : "Sold out") : left ? `${left} place${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""}` : "Complet";
          el.classList.toggle("is-full", !left);
        });
      }
    }).catch(() => {});
  }, [slug, events, lang]);
  return null;
}

export function EventDialog({ slug, brand, events, lang }: { slug?: string; brand: string; events: Ev[]; lang?: Lang }) {
  const L = pick(lang);
  const en = (lang ?? "fr") !== "fr";
  const [id, setId] = usePrefixOpener("#evenement-");
  const ev = events.find((e) => e.id === id);
  const [people, setPeople] = useState(2);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const close = () => { setId(null); setDone(""); setError(""); };
  // Jury 01/01 n°36 : on ne propose pas plus de places qu'il n'en reste.
  const [left, setLeft] = useState<number | null>(null);
  const seats = ev?.seats ?? 0;
  useEffect(() => {
    setLeft(null);
    if (!id || !seats || preview(slug)) return;
    let alive = true;
    fetch(`/api/evenement?slug=${slug}`).then((r) => r.json()).then(({ taken }) => {
      if (!alive || !taken) return;
      const n = Math.max(0, seats - (taken[id] ?? 0));
      setLeft(n);
      setPeople((p) => Math.max(1, Math.min(p, n)));
    }).catch(() => {});
    return () => { alive = false; };
  }, [id, seats, slug]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ev || left === 0) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "");
    setError("");
    if (preview(slug)) return setDone(L(`Ceci est un aperçu : une fois le site en ligne, ${brand} recevra cette réservation.`, `This is a preview: once the site is live, ${brand} will receive this booking.`));
    setBusy(true);
    try {
      const res = await fetch("/api/evenement", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, event: ev.id, name, phone: String(f.get("phone") ?? ""), people, message: String(f.get("message") ?? "") }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(en ? reasonEn(d.error, "Your booking didn't go through. Please call us.") : d.error || "La réservation n'est pas passée.");
      // Billet payant : on part tout de suite sur la page de paiement.
      if (d.payUrl) { window.location.href = d.payUrl; return; }
      setDone(L(`C'est réservé, ${name.split(" ")[0]} ! ${people} place${people > 1 ? "s" : ""} pour « ${ev.title} ». À très vite chez ${brand}.`, `You're booked, ${name.split(" ")[0]}! ${people} seat${people > 1 ? "s" : ""} for “${ev.title}”. See you soon at ${brand}.`));
    } catch (err) {
      setError(friendlyError(err, L("La réservation n'est pas passée.", "Your booking didn't go through."), en));
    } finally {
      setBusy(false);
    }
  }

  if (!ev) return null;
  return (
    <div className="s-modal" role="dialog" aria-modal="true" aria-label={ev.title} onClick={close}>
      <div className="s-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="s-modal-close" onClick={close} aria-label={(lang ?? "fr") !== "fr" ? "Close" : "Fermer"}>×</button>
        {done ? (
          <div className="s-modal-done">
            <p className="s-display s-modal-title">{done}</p>
            {!preview(slug) && <AddToCalendar en={en} ev={{ title: `${ev.title} · ${brand}`, day: ev.date, time: /^\d{2}:\d{2}$/.test(ev.time) ? ev.time : "19:00", minutes: 180 }} />}
            <button type="button" className="s-btn" onClick={close}>{(lang ?? "fr") !== "fr" ? "Close" : "Fermer"}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="s-eyebrow">{en ? new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${ev.date}T12:00:00Z`)) : dateLong(ev.date)} · {en ? ev.time : ev.time.replace(":", "h")}</p>
            <h2 className="s-display s-modal-title">{ev.title}</h2>
            {ev.price && <p className="s-modal-note">{ev.price} {L("par personne", "per person")}{ev.seats ? L(" · places limitées", " · limited seats") : ""}</p>}
            <p className="s-order-cat">{L("Nombre de places", "Number of seats")}</p>
            <div className="s-chips">
              {[1, 2, 3, 4, 5, 6, 8].filter((n) => left === null || n <= Math.max(1, left)).map((n) => <button key={n} type="button" className={people === n ? "on" : ""} onClick={() => setPeople(n)}>{n}</button>)}
            </div>
            {left !== null && left <= 8 && <p className="s-modal-note" role="status">{left ? L(left > 1 ? `Plus que ${left} places.` : "Plus qu'une place.", left > 1 ? `Only ${left} seats left.` : "Only one seat left.") : L("C'est complet.", "Sold out.")}</p>}
            <div className="s-field-row">
              <label className="s-field"><span>{(lang ?? "fr") !== "fr" ? "Name" : "Nom"}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
              <label className="s-field"><span>{(lang ?? "fr") !== "fr" ? "Phone" : "Téléphone"}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /><PhoneWhy lang={lang} /></label>
            </div>
            <label className="s-field"><span>Message <em>{(lang ?? "fr") !== "fr" ? "(optional)" : "(facultatif)"}</em></span><textarea name="message" rows={2} maxLength={300} /></label>
            {error && <p className="s-modal-error" role="alert">{error}</p>}
            <button className="s-btn s-btn-full" disabled={busy || left === 0}>{busy ? L("Envoi…", "Sending…") : left === 0 ? L("Complet", "Sold out") : L(`Réserver ${people} place${people > 1 ? "s" : ""}`, `Book ${people} seat${people > 1 ? "s" : ""}`)}</button>
            <p className="s-modal-note">{ev.price ? (ev.online ? L("Paiement sécurisé en ligne à l'étape suivante.", "Secure online payment on the next step.") : L("Règlement sur place le soir même.", "Pay on the night.")) : L("Gratuit, sans engagement.", "Free, no commitment.")} {L("En cas d'empêchement, merci de prévenir.", "If you can't make it, please let us know.")}</p>
          </form>
        )}
      </div>
    </div>
  );
}

export function JobDialog({ slug, brand, jobs, lang }: { slug?: string; brand: string; jobs: Job[]; lang?: Lang }) {
  const L = pick(lang);
  const [key, setKey] = usePrefixOpener("#postuler");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState("");
  const job = key ? jobs[Number(key.slice(1))] ?? null : null;
  const close = () => { setKey(null); setDone(""); setError(""); setFile(""); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    f.set("slug", slug ?? "");
    f.set("job", job?.title ?? "");
    setError("");
    if (preview(slug)) return setDone(L(`Ceci est un aperçu : une fois le site en ligne, ${brand} recevra votre candidature.`, `This is a preview: once the site is live, ${brand} will receive your application.`));
    setBusy(true);
    try {
      const res = await fetch("/api/candidature", { method: "POST", body: f });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((lang ?? "fr") !== "fr" ? "Your application didn't go through. Please try again." : d.error || "La candidature n'est pas passée.");
      setDone(L(`Merci ${String(f.get("name")).split(" ")[0]} ! Votre candidature est bien arrivée chez ${brand}. Nous vous recontactons très vite.`, `Thank you ${String(f.get("name")).split(" ")[0]}! ${brand} has received your application. We'll get back to you very soon.`));
    } catch (err) {
      setError(friendlyError(err, L("La candidature n'est pas passée.", "Your application didn't go through.")));
    } finally {
      setBusy(false);
    }
  }

  if (key === null) return null;
  return (
    <div className="s-modal" role="dialog" aria-modal="true" aria-label={L("Postuler", "Apply")} onClick={close}>
      <div className="s-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="s-modal-close" onClick={close} aria-label={(lang ?? "fr") !== "fr" ? "Close" : "Fermer"}>×</button>
        {done ? (
          <div className="s-modal-done">
            <p className="s-display s-modal-title">{done}</p>
            <button type="button" className="s-btn" onClick={close}>{(lang ?? "fr") !== "fr" ? "Close" : "Fermer"}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="s-eyebrow">{L("On recrute", "We're hiring")}</p>
            <h2 className="s-display s-modal-title">{job ? `${job.title}${job.kind ? ` · ${job.kind}` : ""}` : L(`Rejoindre ${brand}`, `Join ${brand}`)}</h2>
            <div className="s-field-row">
              <label className="s-field"><span>{(lang ?? "fr") !== "fr" ? "Name" : "Nom"}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
              <label className="s-field"><span>{(lang ?? "fr") !== "fr" ? "Phone" : "Téléphone"}</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
            </div>
            <label className="s-field"><span>E-mail <em>{L("(facultatif)", "(optional)")}</em></span><input name="email" type="email" autoComplete="email" maxLength={120} /></label>
            <label className="s-field"><span>{L("Quelques mots sur vous", "A few words about you")}</span><textarea name="message" rows={3} maxLength={1500} placeholder={L("Votre expérience, vos disponibilités…", "Your experience, when you're available…")} /></label>
            <label className="s-file">
              <input type="file" name="cv" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
              <span>{file ? `📎 ${file}` : L("📎 Joindre mon CV (PDF ou photo, facultatif)", "📎 Attach my CV (PDF or photo, optional)")}</span>
            </label>
            {error && <p className="s-modal-error" role="alert">{error}</p>}
            <button className="s-btn s-btn-full" disabled={busy}>{busy ? L("Envoi…", "Sending…") : L("Envoyer ma candidature", "Send my application")}</button>
            <p className="s-modal-note">{L("Vos informations sont transmises uniquement à", "Your details are only shared with")} {brand}.</p>
          </form>
        )}
      </div>
    </div>
  );
}

export function NewsletterForm({ slug, brand, perk, lang }: { slug?: string; brand: string; perk: string; lang?: Lang }) {
  const L = pick(lang);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    if (preview(slug)) return setDone(L("Ceci est un aperçu : une fois le site en ligne, l'inscription sera enregistrée.", "This is a preview: once the site is live, your sign-up will be saved."));
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, contact: String(f.get("contact") ?? ""), consent: f.get("consent") === "on" }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((lang ?? "fr") !== "fr" ? "Sign-up failed. Please check your e-mail or phone number." : d.error || "Inscription impossible.");
      setDone(d.confirm ? L("Dernière étape : ouvrez l'e-mail que nous venons de vous envoyer et touchez le bouton pour confirmer. Pensez à regarder dans les courriers indésirables.", "One last step: open the e-mail we just sent you and tap the button to confirm. Please check your spam folder too.") : d.kind === "sms" ? L(`C'est noté ! Vous recevrez les nouvelles de ${brand} par SMS.`, `You're in! ${brand} will text you its news.`) : L(`C'est noté ! Vous recevrez les nouvelles de ${brand} par e-mail.`, `You're in! ${brand} will e-mail you its news.`));
    } catch (err) {
      setError(friendlyError(err, L("Inscription impossible.", "Sign-up failed.")));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="s-news-done s-display" role="status">{done}</p>;
  return (
    <form className="s-news-form" onSubmit={submit}>
      <div className="s-news-row">
        <input name="contact" required minLength={6} maxLength={120} placeholder={L("E-mail ou téléphone", "E-mail or phone")} aria-label={L("E-mail ou téléphone", "E-mail or phone")} autoComplete="email" />
        <button className="s-btn" disabled={busy}>{busy ? "…" : L("Je m'inscris", "Sign me up")}</button>
      </div>
      <label className="s-news-consent"><input type="checkbox" name="consent" required /> {(lang ?? "fr") !== "fr" ? <>I agree to receive news and offers from {brand}. Unsubscribe at any time with the link in each e-mail, or by replying STOP to a text message.</> : <>J&apos;accepte de recevoir les nouvelles et offres de {brand}. Désinscription à tout moment : lien en bas de chaque e-mail, ou STOP par message.</>}</label>
      {perk && <p className="s-news-perk">🎁 {perk}</p>}
      {error && <p className="s-modal-error" role="alert">{error}</p>}
    </form>
  );
}
