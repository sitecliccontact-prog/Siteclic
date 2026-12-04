"use client";

import { useState } from "react";

type Colors = { accent: string; onAccent: string; line: string; surface: string; muted: string };

/** Note de 1 à 5 + commentaire. Le lien Google est proposé à tout le monde, quelle que soit la note (règles Google). */
export function FeedbackForm({ slug, google, colors: c }: { slug: string; google: string; colors: Colors }) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/note", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, stars, text, contact }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok || slug.startsWith("exemple-")) setDone(true); else setError(d?.error || "Envoi impossible.");
    setBusy(false);
  }
  const field = { width: "100%", padding: "12px 14px", borderRadius: 14, border: `1px solid ${c.line}`, background: c.surface, color: "inherit", font: "inherit", boxSizing: "border-box" as const };
  if (done) {
    return (
      <div style={{ marginTop: 28 }}>
        <p style={{ fontSize: 22 }}>Merci beaucoup ! 🙏</p>
        {google && (
          <>
            <p style={{ color: c.muted }}>Vous pouvez aussi partager votre avis sur Google, ça aide énormément un commerce indépendant.</p>
            <a href={google} target="_blank" rel="noreferrer" style={{ display: "inline-block", marginTop: 8, padding: "14px 22px", borderRadius: 999, background: c.accent, color: c.onAccent, textDecoration: "none", fontWeight: 600 }}>Laisser un avis Google</a>
          </>
        )}
      </div>
    );
  }
  return (
    <div style={{ marginTop: 28, display: "grid", gap: 14 }}>
      <div role="radiogroup" aria-label="Note" style={{ display: "flex", gap: 8, fontSize: 40 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} onClick={() => setStars(n)}
            style={{ background: "none", border: 0, cursor: "pointer", color: n <= stars ? c.accent : c.line, fontSize: 40, padding: 0 }}>★</button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} placeholder="Un mot sur le service, les plats, l'accueil… (facultatif)" style={field} />
      <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="Téléphone ou e-mail si vous voulez qu'on vous réponde (facultatif)" style={field} />
      {error && <p style={{ color: "#e5484d", margin: 0 }}>{error}</p>}
      <button type="button" disabled={!stars || busy} onClick={send}
        style={{ padding: "15px 22px", borderRadius: 999, border: 0, background: c.accent, color: c.onAccent, fontWeight: 600, font: "inherit", opacity: stars ? 1 : 0.4 }}>
        {busy ? "Envoi…" : "Envoyer mon avis"}
      </button>
    </div>
  );
}
