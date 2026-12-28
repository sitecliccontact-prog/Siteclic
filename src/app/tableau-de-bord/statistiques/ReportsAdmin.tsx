"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type ReportRow = { id: number; created_at: string; email: string; site_name: string; message: string; page: string; device: string; last_error: string; status: string };
export type IncidentRow = { fingerprint: string; message: string; source: string; path: string; times: number; last_at: string };

const when = (d: string) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const ticket = (id: number) => `SC-${String(id).padStart(4, "0")}`;
const SOURCES: Record<string, string> = { ia: "IA", serveur: "Serveur", ecran: "Écran", email: "E-mails", paiement: "Paiement" };

/** Signalements des commerçants + erreurs des 7 derniers jours (texte SQL 29). */
export function ReportsAdmin({ reports, incidents, ready }: { reports: ReportRow[]; incidents: IncidentRow[]; ready: boolean }) {
  const [rows, setRows] = useState(reports);
  async function done(id: number) {
    const { error } = await createClient().rpc("team_report_done", { p_id: id });
    if (!error) setRows((l) => l.map((r) => (r.id === id ? { ...r, status: "regle" } : r)));
  }
  const open = rows.filter((r) => r.status !== "regle").length;
  return (
    <>
      <div id="signalements" className="mt-6 rounded-3xl border border-line bg-card p-5">
        <p className="font-medium">🛠 Signalements des commerçants {open > 0 && <span className="ml-1 rounded-full bg-clic px-2 py-0.5 text-xs text-onclic">{open} à traiter</span>}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">Promesse des CGV : réponse sous 48 h ouvrées. Répondez depuis l&apos;e-mail reçu (bouton « Répondre »), puis appuyez sur « Réglé ».</p>
        {!ready && <p className="mt-3 text-sm text-clic">Texte SQL 29 pas encore lancé dans Supabase.</p>}
        {ready && !rows.length && <p className="mt-3 text-sm text-muted">Aucun signalement pour l&apos;instant 👍</p>}
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.id} className={`rounded-2xl bg-white/5 p-3 ${r.status === "regle" ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs text-muted">{ticket(r.id)} · {when(r.created_at)} · {r.site_name || r.email}</p>
                {r.status === "regle"
                  ? <span className="shrink-0 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11px] text-emerald-300">Réglé</span>
                  : <button type="button" onClick={() => done(r.id)} className="shrink-0 rounded-full bg-clic px-3 py-1 text-xs font-medium text-onclic">Réglé</button>}
              </div>
              <p className="mt-1 text-sm">« {r.message} »</p>
              <p className="mt-1 break-words text-[11px] text-muted">{r.email} · {r.page} · {r.device}{r.last_error ? ` · Erreur : ${r.last_error}` : ""}</p>
            </li>
          ))}
        </ul>
      </div>

      <div id="incidents" className="mt-6 rounded-3xl border border-line bg-card p-5">
        <p className="font-medium">🚨 Erreurs des 7 derniers jours</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">Notées automatiquement. Vous recevez un e-mail si une erreur arrive 3 fois en 1 heure, ou tout de suite si le crédit IA est épuisé. Effacées après 90 jours.</p>
        {ready && !incidents.length && <p className="mt-3 text-sm text-muted">Aucune erreur 👍</p>}
        <ul className="mt-3 space-y-2">
          {incidents.map((i) => (
            <li key={i.fingerprint} className="rounded-2xl bg-white/5 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 break-words text-sm">{i.message}</p>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${i.times >= 3 ? "bg-red-500/15 text-red-300" : "bg-white/10 text-muted"}`}>{i.times}×</span>
              </div>
              <p className="mt-1 text-[11px] text-muted">{SOURCES[i.source] ?? i.source} · {i.path || "—"} · dernière fois {when(i.last_at)}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
