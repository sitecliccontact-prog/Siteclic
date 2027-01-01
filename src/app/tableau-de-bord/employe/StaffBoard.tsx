"use client";

import { useState } from "react";

export type StaffSite = {
  id: string; name: string; slug: string | null;
  special: { title?: string; text?: string; date?: string } | null;
  notice: { text?: string; until?: string } | null;
  happy: { enabled?: boolean; text?: string; days?: number[]; from?: string; to?: string } | null;
};

const input = "w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60";
const primary = "rounded-full bg-clic px-5 py-2.5 text-sm font-medium text-onclic disabled:opacity-40";
const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

export function StaffBoard({ sites }: { sites: StaffSite[] }) {
  return <div className="mt-8 space-y-6">{sites.map((s) => <SiteBlock key={s.id} s={s} />)}</div>;
}

function SiteBlock({ s }: { s: StaffSite }) {
  const fresh = s.special?.date && Date.now() - Date.parse(s.special.date) < 20 * 3600 * 1000;
  const [title, setTitle] = useState(s.special?.title || "Menu du jour");
  const [text, setText] = useState(fresh ? s.special?.text ?? "" : "");
  const [notice, setNotice] = useState(s.notice?.text ?? "");
  const [happy, setHappy] = useState({ enabled: false, text: "", days: [1, 2, 3, 4, 5], from: "17:00", to: "19:00", ...s.happy });
  const [happyOn, setHappyOn] = useState(Boolean(s.happy?.enabled && s.happy.text));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function send(key: string, value: unknown, ok: string) {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/equipe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: s.id, key, value }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    setMsg(res?.ok ? ok : d?.error || "Enregistrement impossible.");
    setBusy(false);
    return Boolean(res?.ok);
  }
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="font-display text-xl font-semibold">{s.name}</h2>
      {s.slug && <a href={`/s/${s.slug}`} target="_blank" rel="noreferrer" className="text-xs text-clic underline underline-offset-4">Voir le site</a>}

      <p className="mt-5 text-sm font-medium">Menu du jour</p>
      <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={`${input} mt-2`} />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1200} placeholder="Un plat par ligne" className={`${input} mt-2`} />
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={busy || !text.trim()} onClick={() => send("special", { title, text }, "Menu du jour en ligne ✓")} className={primary}>Mettre en ligne</button>
        <button type="button" disabled={busy} onClick={() => { setText(""); send("special", null, "Menu du jour retiré."); }} className="text-sm text-muted underline underline-offset-4">Retirer</button>
      </div>

      <p className="mt-6 text-sm font-medium">Annonce en haut du site</p>
      <input value={notice} onChange={(e) => setNotice(e.target.value)} maxLength={200} placeholder="Ex. Fermé exceptionnellement ce soir" className={`${input} mt-2`} />
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={busy || !notice.trim()} onClick={() => send("notice", { text: notice }, "Annonce en ligne ✓")} className={primary}>Afficher</button>
        <button type="button" disabled={busy} onClick={() => { setNotice(""); send("notice", null, "Annonce retirée."); }} className="text-sm text-muted underline underline-offset-4">Retirer</button>
      </div>

      <p className="mt-6 text-sm font-medium">Happy hour</p>
      <input value={happy.text} onChange={(e) => setHappy({ ...happy, text: e.target.value })} maxLength={120} placeholder="Ex. Spritz à 5 €, planche à partager -20 %" className={`${input} mt-2`} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {DAYS.map((d, k) => (
          <button key={d} type="button" onClick={() => setHappy({ ...happy, days: happy.days.includes(k) ? happy.days.filter((x) => x !== k) : [...happy.days, k] })}
            className={`rounded-full px-3 py-1 text-xs ${happy.days.includes(k) ? "bg-clic text-onclic" : "border border-line text-muted"}`}>{d}</button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input type="time" value={happy.from} onChange={(e) => setHappy({ ...happy, from: e.target.value })} className={input} aria-label="De" />
        <input type="time" value={happy.to} onChange={(e) => setHappy({ ...happy, to: e.target.value })} className={input} aria-label="À" />
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" disabled={busy || !happy.text.trim()} onClick={async () => { if (await send("happy", { ...happy, enabled: true }, "Happy hour en ligne ✓")) setHappyOn(true); }} className={primary}>Enregistrer le happy hour</button>
        {/* Jury 01/01 n°18 : l'employé peut aussi l'arrêter. */}
        {happyOn && <button type="button" disabled={busy} onClick={async () => { if (await send("happy", { ...happy, enabled: false }, "Happy hour arrêté.")) setHappyOn(false); }} className="text-sm text-muted underline underline-offset-4">Arrêter</button>}
      </div>
      {msg && <p className="mt-3 text-sm text-ink/80" role="status">{msg}</p>}
    </section>
  );
}

export type StaffWeek = { site_id: string; name: string; week: string; rows: { name: string; days: string[] }[] };
const WEEK = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

/** Planning des employés : chaque semaine, en lecture seule. */
export function StaffPlanning({ weeks }: { weeks: StaffWeek[]; email: string }) {
  return (
    <div className="mt-8 space-y-4">
      {weeks.map((w) => (
        <section key={w.site_id + w.week} className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs uppercase tracking-widest text-muted">{w.name}</p>
          <h2 className="mt-1 font-display text-xl font-semibold">Planning · semaine du {new Date(`${w.week}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" })}</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr><th className="text-left font-normal text-muted" />{WEEK.map((d) => <th key={d} className="font-normal text-muted">{d}</th>)}</tr></thead>
              <tbody>
                {w.rows.map((r) => (
                  <tr key={r.name} className="border-t border-line">
                    <td className="py-2 pr-2 font-medium">{r.name}</td>
                    {r.days.map((d, k) => <td key={k} className={`py-2 text-center text-xs ${d ? "text-ink" : "text-muted"}`}>{d || "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
