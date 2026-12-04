"use client";

import { useState } from "react";

type Colors = { accent: string; onAccent: string; line: string; surface: string; muted: string };

/** Montant en euros (« 42,50 ») → centimes. */
const cents = (v: string) => Math.round((parseFloat(v.replace(",", ".").replace(/[^\d.]/g, "")) || 0) * 100);
const euros = (c: number) => (c / 100).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export function PayForm({ slug, table, bill, tips, tipText, colors: c }: { slug: string; table: string; bill: boolean; tips: boolean; tipText: string; colors: Colors }) {
  const [amount, setAmount] = useState("");
  const [pct, setPct] = useState<number | null>(bill ? null : -1);
  const [custom, setCustom] = useState(bill ? "" : "5");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const a = bill ? cents(amount) : 0;
  const tip = !tips ? 0 : pct === -1 ? cents(custom) : pct ? Math.round((a * pct) / 100) : 0;
  const total = a + tip;

  async function pay() {
    setBusy(true);
    setError("");
    if (slug.startsWith("exemple-")) { setError("Ceci est un aperçu : sur le vrai site, le paiement s'ouvre ici."); setBusy(false); return; }
    const res = await fetch("/api/addition", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, amount: a, tip, table }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.payUrl) window.location.href = d.payUrl;
    else { setError(d?.error || "Le paiement n'a pas pu s'ouvrir."); setBusy(false); }
  }

  const field = { width: "100%", padding: "16px 18px", borderRadius: 16, border: `1px solid ${c.line}`, background: c.surface, color: "inherit", font: "inherit", fontSize: 28, fontWeight: 700, boxSizing: "border-box" as const };
  const chip = (on: boolean) => ({ flex: 1, padding: "12px 0", borderRadius: 999, border: `1px solid ${on ? c.accent : c.line}`, background: on ? c.accent : "transparent", color: on ? c.onAccent : "inherit", font: "inherit", fontWeight: 600, cursor: "pointer" });
  return (
    <div style={{ marginTop: 24, display: "grid", gap: 18 }}>
      {bill && (
        <label style={{ display: "grid", gap: 6 }}>
          <span style={{ fontSize: 13, color: c.muted }}>Montant de l&apos;addition</span>
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00 €" style={field} aria-label="Montant de l'addition" />
        </label>
      )}
      {tips && (
        <div style={{ display: "grid", gap: 8 }}>
          <span style={{ fontSize: 13, color: c.muted }}>{bill ? (tipText || "Un pourboire pour l'équipe ?") : "Montant du pourboire"}</span>
          <div style={{ display: "flex", gap: 8 }}>
            {bill && [0, 5, 10, 15].map((p) => <button key={p} type="button" onClick={() => setPct(p)} style={chip(pct === p || (p === 0 && pct === null))}>{p ? `${p} %` : "Non merci"}</button>)}
            {!bill && [2, 5, 10].map((v) => <button key={v} type="button" onClick={() => { setPct(-1); setCustom(String(v)); }} style={chip(custom === String(v))}>{v} €</button>)}
            <button type="button" onClick={() => setPct(-1)} style={chip(pct === -1 && (bill || ![2, 5, 10].map(String).includes(custom)))}>Autre</button>
          </div>
          {pct === -1 && <input inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Montant en €" style={{ ...field, fontSize: 18 }} aria-label="Pourboire" />}
        </div>
      )}
      <button type="button" disabled={busy || total < 100} onClick={pay}
        style={{ padding: "18px 22px", borderRadius: 999, border: 0, background: c.accent, color: c.onAccent, font: "inherit", fontWeight: 700, fontSize: 17, opacity: busy || total < 100 ? 0.5 : 1, cursor: "pointer" }}>
        {busy ? "Ouverture du paiement…" : `Payer ${total >= 100 ? euros(total) : ""}`}
      </button>
      {error && <p role="alert" style={{ margin: 0, color: "#e5484d", fontSize: 14 }}>{error}</p>}
      <p style={{ margin: 0, fontSize: 12, color: c.muted, textAlign: "center" }}>🔒 Paiement sécurisé par Stripe. Reçu par e-mail.</p>
    </div>
  );
}
