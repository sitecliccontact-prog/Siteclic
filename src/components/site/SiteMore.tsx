"use client";

import { useEffect, useRef, useState } from "react";
import { friendlyError } from "@/lib/errors";

/* Avant / Après, compte à rebours de l'offre du moment, bouton Partager, avis laissés par les visiteurs. */

type Lang = "fr" | "en";
const pick = (lang: Lang | undefined) => (fr: string, en: string) => (lang === "en" ? en : fr);
const preview = (slug?: string) => !slug || slug.startsWith("exemple-");

/** Deux photos superposées : on fait glisser le curseur pour comparer. */
export function BeforeAfter({ before, after, caption, lang }: { before: string; after: string; caption: string; lang?: Lang }) {
  const L = pick(lang);
  const [pos, setPos] = useState(50);
  return (
    <figure className="s-ba" data-r>
      <div className="s-ba-frame" style={{ "--pos": `${pos}%` } as React.CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={after} alt={L("Après", "After")} loading="lazy" referrerPolicy="no-referrer" />
        <div className="s-ba-before" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={before} alt="" loading="lazy" referrerPolicy="no-referrer" />
        </div>
        <span className="s-ba-tag s-ba-tag-l">{L("Avant", "Before")}</span>
        <span className="s-ba-tag s-ba-tag-r">{L("Après", "After")}</span>
        <span className="s-ba-line" aria-hidden><i>‹ ›</i></span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))}
          aria-label={L("Comparer avant et après", "Compare before and after")} />
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** « Plus que 2 jours » : calculé sur le téléphone du visiteur (la page peut être gardée en cache). */
export function PromoCountdown({ until, lang }: { until: string; lang?: Lang }) {
  const L = pick(lang);
  const [left, setLeft] = useState<string>("");
  useEffect(() => {
    const tick = () => {
      // Fin de l'offre : minuit à Paris le soir du dernier jour (approximation à l'heure près, suffisante ici).
      const end = new Date(`${until}T23:59:59+01:00`).getTime();
      const ms = end - Date.now();
      if (ms <= 0) return setLeft(L("Offre terminée", "Offer ended"));
      const d = Math.floor(ms / 86400000);
      const h = Math.floor((ms % 86400000) / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      setLeft(d >= 1
        ? L(`Plus que ${d} j ${h} h`, `${d}d ${h}h left`)
        : L(`Dernier jour · encore ${h} h ${String(m).padStart(2, "0")}`, `Last day · ${h}h ${String(m).padStart(2, "0")}m left`));
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="s-promo-left" aria-live="polite">{left || " "}</span>;
}

/** Code promo : touché = copié. */
export function PromoCode({ code, lang }: { code: string; lang?: Lang }) {
  const L = pick(lang);
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="s-promo-code" onClick={() => {
      navigator.clipboard?.writeText(code).then(() => { setOk(true); setTimeout(() => setOk(false), 1800); }, () => null);
    }}>
      <span>{L("Code", "Code")}</span><b>{code}</b><small>{ok ? L("Copié ✓", "Copied ✓") : L("Copier", "Copy")}</small>
    </button>
  );
}

/** Partager le site : menu du téléphone (WhatsApp, SMS…) ou lien copié. */
export function ShareButton({ brand, lang, className = "s-link" }: { brand: string; lang?: Lang; className?: string }) {
  const L = pick(lang);
  const [msg, setMsg] = useState("");
  async function share() {
    const url = window.location.href.split("#")[0];
    const text = L(`Je te conseille ${brand} :`, `You should try ${brand}:`);
    try {
      if (navigator.share) return await navigator.share({ title: brand, text, url });
      await navigator.clipboard.writeText(url);
      setMsg(L("Lien copié ✓", "Link copied ✓"));
    } catch {
      /* partage annulé */
    }
    setTimeout(() => setMsg(""), 2000);
  }
  return <button type="button" onClick={share} className={className}>{msg || L("Partager à un ami", "Share with a friend")}</button>;
}

/** Formulaire « Laisser un avis » : l'avis est envoyé au commerçant, qui le valide avant qu'il apparaisse. */
export function ReviewForm({ slug, brand, lang }: { slug?: string; brand: string; lang?: Lang }) {
  const L = pick(lang);
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const started = useRef(Date.now());

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    if (preview(slug)) return setDone(L("Ceci est un aperçu : une fois le site en ligne, les avis arriveront chez le commerçant.", "This is a preview: once the site is live, reviews will reach the owner."));
    // Petit piège à robots : champ invisible rempli ou envoi trop rapide.
    if (f.get("website") || Date.now() - started.current < 2500) return setDone(L("Merci !", "Thank you!"));
    setBusy(true);
    try {
      const res = await fetch("/api/avis", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name: String(f.get("name") ?? ""), text: String(f.get("text") ?? ""), stars }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(lang === "en" ? "Your review could not be sent. Please try again later." : d.error || "Envoi impossible.");
      setDone(L(`Merci ! Votre avis a été envoyé à ${brand}. Il apparaîtra une fois validé.`, `Thank you! Your review was sent to ${brand}. It will appear once approved.`));
    } catch (err) {
      setError(friendlyError(err, L("Envoi impossible.", "Could not send.")));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className="s-rv-done s-display" role="status">{done}</p>;
  if (!open) return <button type="button" className="s-btn s-btn-line" onClick={() => { setOpen(true); started.current = Date.now(); }}>{L("Laisser un avis", "Write a review")}</button>;
  return (
    <form className="s-rv-form" onSubmit={submit}>
      <div className="s-rv-stars" role="radiogroup" aria-label={L("Votre note", "Your rating")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n}/5`} onClick={() => setStars(n)} className={n <= stars ? "on" : ""}>★</button>
        ))}
      </div>
      <input name="name" required maxLength={60} placeholder={L("Votre prénom", "Your first name")} aria-label={L("Votre prénom", "Your first name")} autoComplete="given-name" />
      <textarea name="text" required minLength={10} maxLength={400} rows={3} placeholder={L("Votre expérience en quelques mots", "Your experience in a few words")} aria-label={L("Votre avis", "Your review")} />
      <input name="website" tabIndex={-1} autoComplete="off" className="s-hp" aria-hidden />
      <button className="s-btn" disabled={busy}>{busy ? "…" : L("Envoyer mon avis", "Send my review")}</button>
      {error && <p className="s-modal-error" role="alert">{error}</p>}
    </form>
  );
}
