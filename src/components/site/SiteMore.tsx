"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { friendlyError } from "@/lib/errors";
import { responsive } from "@/lib/site/photo-sizes";

/* Avant / Après, compte à rebours de l'offre du moment, bouton Partager, avis laissés par les visiteurs. */

type Lang = string;
const pick = (lang: Lang | undefined) => (fr: string, en: string) => ((lang ?? "fr") !== "fr" ? en : fr);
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
          <img src={before} alt={L("Avant", "Before")} loading="lazy" referrerPolicy="no-referrer" />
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

/** Minuit à Paris à la fin du jour donné (été comme hiver). */
function parisMidnightAfter(day: string) {
  const utc = new Date(`${day}T00:00:00Z`).getTime() + 86400000;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(utc));
  return utc - hour * 3600000;
}

/** « Plus que 2 jours » : calculé sur le téléphone du visiteur (la page peut être gardée en cache). */
export function PromoCountdown({ until, lang }: { until: string; lang?: Lang }) {
  const L = pick(lang);
  const [left, setLeft] = useState<string>("");
  useEffect(() => {
    const tick = () => {
      // Fin de l'offre : minuit à Paris, le soir du dernier jour.
      const end = parisMidnightAfter(until);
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
  const [state, setState] = useState<"" | "ok" | "ko">("");
  const show = (s: "ok" | "ko") => { setState(s); setTimeout(() => setState(""), s === "ok" ? 1800 : 4000); };
  return (
    <button type="button" className="s-promo-code" onClick={async () => {
      try { await navigator.clipboard.writeText(code); show("ok"); } catch { show("ko"); }
    }}>
      <span>{L("Code", "Code")}</span><b>{code}</b><small role="status">{state === "ok" ? L("Copié ✓", "Copied ✓") : state === "ko" ? L("À noter : copie impossible", "Please note it: copy failed") : L("Copier", "Copy")}</small>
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
  const [stars, setStars] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const started = useRef(Date.now());

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setError("");
    if (!stars) return setError(L("Choisissez votre note : touchez les étoiles.", "Choose your rating: tap the stars."));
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
      if (!res.ok) throw new Error((lang ?? "fr") !== "fr" ? "Your review could not be sent. Please try again later." : d.error || "Envoi impossible.");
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

/** Galerie : un toucher sur une photo l'ouvre en grand (on glisse ou on touche les flèches pour passer à la suivante). */
export function PhotoGallery({ photos, className, lang, name }: { photos: string[]; className: string; lang?: Lang; name?: string }) {
  const L = pick(lang);
  const [open, setOpen] = useState<number | null>(null);
  const startX = useRef<number | null>(null);
  const n = photos.length;
  const go = (d: number) => setOpen((i) => (i === null ? i : (i + d + n) % n));
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open === null]);

  const round: CSSProperties = {
    position: "absolute", display: "grid", placeItems: "center", width: 46, height: 46, borderRadius: 999,
    border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.08)", color: "#fff", fontSize: 22, lineHeight: 1, cursor: "pointer",
  };
  return (
    <>
      <div className={className}>
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={src} {...responsive(src)} alt={`${name ?? ""} · photo ${i + 1}`} loading="lazy" referrerPolicy="no-referrer" data-r role="button" tabIndex={0}
            aria-label={`${name ? `${name} · ` : ""}${L(`Agrandir la photo ${i + 1}`, `Enlarge photo ${i + 1}`)}`}
            onClick={() => setOpen(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(i); } }}
            style={{ "--d": `${(i % 3) * 110}ms` } as CSSProperties} />
        ))}
      </div>
      {open !== null && createPortal(
        <div role="dialog" aria-modal="true" aria-label={L("Photo en grand", "Enlarged photo")} onClick={() => setOpen(null)}
          onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (startX.current === null) return;
            const dx = e.changedTouches[0].clientX - startX.current;
            startX.current = null;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}
          style={{ position: "fixed", inset: 0, zIndex: 1000, display: "grid", placeItems: "center", background: "rgba(6,6,8,.95)", animation: "sc-zoom .22s ease" }}>
          <style>{"@keyframes sc-zoom{from{opacity:0}to{opacity:1}}"}</style>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[open]} alt={`${name ?? ""} · photo ${open + 1}`} referrerPolicy="no-referrer" onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "min(94vw, 1400px)", maxHeight: "82dvh", objectFit: "contain", borderRadius: 6, boxShadow: "0 30px 80px rgba(0,0,0,.5)" }} />
          <button type="button" aria-label={L("Fermer", "Close")} onClick={() => setOpen(null)} style={{ ...round, top: 16, right: 16 }}>×</button>
          {n > 1 && <>
            <button type="button" aria-label={L("Photo précédente", "Previous photo")} onClick={(e) => { e.stopPropagation(); go(-1); }} style={{ ...round, left: 14, top: "50%", transform: "translateY(-50%)" }}>‹</button>
            <button type="button" aria-label={L("Photo suivante", "Next photo")} onClick={(e) => { e.stopPropagation(); go(1); }} style={{ ...round, right: 14, top: "50%", transform: "translateY(-50%)" }}>›</button>
            <p style={{ position: "absolute", bottom: 18, left: 0, right: 0, margin: 0, textAlign: "center", color: "rgba(255,255,255,.6)", fontSize: 12, letterSpacing: ".2em" }}>{open + 1} / {n}</p>
          </>}
        </div>,
        document.body,
      )}
    </>
  );
}
