"use client";

import { PhoneWhy } from "./PhoneWhy";
import { friendlyError } from "@/lib/errors";
import { reasonEn } from "@/lib/site/reason-en";
import { AddToCalendar, type CalEvent } from "./AddToCalendar";
import { useEffect, useMemo, useRef, useState } from "react";
import { duringBreak } from "@/lib/site/open-now";
import { closedOn, type SiteContent } from "@/lib/site/schema";

/* Prise de rendez-vous (coiffeurs, instituts…) : prestation, personne, jour, créneau libre. S'ouvre avec tout lien vers #rendez-vous. */

type Appts = NonNullable<SiteContent["appointments"]>;
type Busy = { at_time: string; minutes: number; staff: string };

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const nowMin = () => toMin(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit" }).format(new Date()));
const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());

function nextDays(open: number[], n = 14) {
  const out: string[] = [];
  const start = new Date(`${parisToday()}T12:00:00Z`);
  for (let k = 0; out.length < n && k < 60; k++) {
    const d = new Date(start.getTime() + k * 86400000);
    if (open.includes(d.getUTCDay())) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
export const dayChip = (iso: string, en = false) => {
  const d = new Date(`${iso}T12:00:00Z`);
  const loc = en ? "en-GB" : "fr-FR";
  return {
    wd: new Intl.DateTimeFormat(loc, { weekday: "short", timeZone: "UTC" }).format(d).replace(".", ""),
    n: d.getUTCDate(),
    m: new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" }).format(d).replace(".", ""),
  };
};

export function AppointmentDialog({ slug, brand, appts, lang, hours, special, notice }: { slug?: string; brand: string; appts: Appts; lang?: string; hours: SiteContent["hours"]; special?: SiteContent["specialHours"]; notice?: SiteContent["notice"] }) {
  const en = (lang ?? "fr") !== "fr";
  const L = (fr: string, english: string) => (en ? english : fr);
  const [open, setOpen] = useState(false);
  const [service, setService] = useState<number | null>(null);
  const [staff, setStaff] = useState("");
  const days = useMemo(() => {
    // Jury 01/01 n°25 : jour fermé (congés, jour férié) ou journée déjà finie = pastille grisée.
    const short = Math.min(...appts.services.map((s) => s.minutes), 240);
    const today = parisToday();
    const now = nowMin() + 30;
    return nextDays(appts.days).map((iso) => {
      let off = closedOn({ notice }, iso);
      if (!off) {
        off = true;
        for (let m = toMin(appts.open); m + short <= toMin(appts.close) && off; m += 15) {
          if ((iso !== today || m >= now) && !duringBreak(hours, special, iso, m, short)) off = false;
        }
      }
      return { iso, off };
    });
  }, [appts.days, appts.services, appts.open, appts.close, hours, special, notice]);
  const [day, setDay] = useState(days.find((d) => !d.off)?.iso ?? days[0]?.iso ?? parisToday());
  const picked = useRef(false); // le client a choisi son jour lui-même
  const [started, setStarted] = useState(false);
  const [reload, setReload] = useState(0);
  const [loadedDay, setLoadedDay] = useState("");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState<Busy[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState("");
  const [cal, setCal] = useState<CalEvent | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const onClick = (e: Event) => {
      if (!(e.target as HTMLElement).closest('a[href="#rendez-vous"]')) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    if (window.location.hash === "#rendez-vous") setOpen(true);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!open || !slug || slug.startsWith("exemple-")) return;
    let alive = true;
    fetch(`/api/rdv?slug=${slug}&day=${day}`).then((r) => r.json()).then((d) => { if (alive) { setBusy(d.busy ?? []); setLoadedDay(day); } }).catch(() => {});
    return () => { alive = false; };
  }, [open, slug, day, done, reload]);

  const svc = service === null ? null : appts.services[service];
  const team = Math.max(1, appts.staff.length);
  const slots = useMemo(() => {
    if (!svc) return [];
    const now = day === parisToday() ? nowMin() + 30 : 0;
    const out: { t: string; free: boolean }[] = [];
    for (let m = toMin(appts.open); m + svc.minutes <= toMin(appts.close); m += 15) {
      if (m < now) continue;
      if (duringBreak(hours, special, day, m, svc.minutes)) continue; // pause de midi, fermeture exceptionnelle
      const over = busy.filter((b) => toMin(b.at_time) < m + svc.minutes && toMin(b.at_time) + b.minutes > m);
      const free = over.length < team && !(staff && over.some((b) => b.staff === staff));
      out.push({ t: toTime(m), free });
    }
    return out;
  }, [svc, busy, staff, team, appts.open, appts.close, day, hours, special]);

  // Jury 01/01 n°25 : journée complète → on avance tout seul jusqu'au premier jour libre (tant que le client n'a pas choisi).
  useEffect(() => {
    if (!svc || picked.current || loadedDay !== day || slots.some((s) => s.free)) return;
    const next = days.find((d) => !d.off && d.iso > day);
    if (next) setDay(next.iso);
  }, [svc, slots, loadedDay, day, days]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (service === null || !time) return setError(L("Choisissez une prestation et un créneau.", "Choose a service and a time."));
    const f = new FormData(e.currentTarget);
    const body = { slug, service, staff, day, time, name: String(f.get("name") ?? ""), phone: String(f.get("phone") ?? ""), message: String(f.get("message") ?? ""), email: String(f.get("email") ?? "").trim() };
    setError("");
    if (!slug || slug.startsWith("exemple-")) return setDone(L(`Ceci est un aperçu : une fois le site en ligne, ${brand} recevra ce rendez-vous.`, `This is a preview: once the site is live, ${brand} will receive this appointment.`));
    setSending(true);
    try {
      const res = await fetch("/api/rdv", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (res.status === 409) { // Jury 01/01 n°27 : l'heure vient d'être prise → la liste est relue, on garde ce que le client a écrit
        setTime("");
        setReload((n) => n + 1);
      }
      if (!res.ok) throw new Error(en ? reasonEn(d.error, "Your appointment didn't go through. Please call us.") : d.error || "Le rendez-vous n'est pas passé. Merci d'appeler.");
      const c = dayChip(day, en);
      setCal({ title: L(`${svc?.name ?? "Rendez-vous"} chez ${brand}${staff ? ` avec ${staff}` : ""}`, `${svc?.name ?? "Appointment"} at ${brand}${staff ? ` with ${staff}` : ""}`), day, time, minutes: svc?.minutes ?? 60 });
      setDone(en
        ? `All set, ${body.name.split(" ")[0]}! ${svc?.name} on ${c.wd} ${c.n} ${c.m} at ${time}${staff ? ` with ${staff}` : ""}. See you soon at ${brand}.`
        : `C'est noté, ${body.name.split(" ")[0]} ! ${svc?.name} le ${c.wd} ${c.n} ${c.m} à ${time.replace(":", "h")}${staff ? ` avec ${staff}` : ""}. À bientôt chez ${brand}.`);
      setTime("");
    } catch (err) {
      setError(friendlyError(err, L("Le rendez-vous n'est pas passé.", "Your appointment didn't go through."), en));
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;
  return (
    <div className="s-modal" role="dialog" aria-modal="true" aria-label={L("Prendre rendez-vous", "Book an appointment")} onClick={() => setOpen(false)}>
      <div className="s-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="s-modal-close" onClick={() => setOpen(false)} aria-label={L("Fermer", "Close")}>×</button>
        {done ? (
          <div className="s-modal-done">
            <p className="s-display s-modal-title">{done}</p>
            {cal && <AddToCalendar ev={cal} en={en} />}
            <button type="button" className="s-btn" onClick={() => { setOpen(false); setDone(""); setCal(null); }}>{L("Fermer", "Close")}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="s-eyebrow">{L("Rendez-vous", "Appointment")}</p>
            <h2 className="s-display s-modal-title">{L("Prendre rendez-vous", "Book an appointment")}</h2>
            <p className="s-order-cat">1 · {L("La prestation", "Service")}</p>
            <div className="s-rdv-services">
              {appts.services.map((s, k) => (
                <button key={k} type="button" className={`s-rdv-svc${service === k ? " on" : ""}`} onClick={() => { setService(k); setTime(""); }}>
                  <span>{s.name}<small>{s.minutes} min</small></span>{s.price && <b>{s.price}</b>}
                </button>
              ))}
            </div>
            {appts.staff.length > 1 && (
              <>
                <p className="s-order-cat">2 · {L("Avec qui ?", "With whom?")}</p>
                <div className="s-chips">
                  {["", ...appts.staff].map((p) => (
                    <button key={p || "any"} type="button" className={staff === p ? "on" : ""} onClick={() => { setStaff(p); setTime(""); }}>{p || L("Sans préférence", "No preference")}</button>
                  ))}
                </div>
              </>
            )}
            <p className="s-order-cat">{appts.staff.length > 1 ? "3" : "2"} · {L("Le jour", "Day")}</p>
            <div className="s-days">
              {days.map(({ iso: d, off }) => {
                const c = dayChip(d, en);
                return (
                  <button key={d} type="button" className={day === d ? "on" : ""} disabled={off} title={off ? L("Fermé", "Closed") : undefined} onClick={() => { picked.current = true; setDay(d); setTime(""); }}>
                    <small>{c.wd}</small><b>{c.n}</b><small>{c.m}</small>
                  </button>
                );
              })}
            </div>
            {svc && (
              <>
                <p className="s-order-cat">{appts.staff.length > 1 ? "4" : "3"} · {L("L'heure", "Time")}</p>
                {slots.some((s) => s.free) ? (
                  <div className="s-slots">
                    {slots.map((s) => (
                      <button key={s.t} type="button" disabled={!s.free} className={time === s.t ? "on" : ""} onClick={() => { picked.current = true; setStarted(true); setTime(s.t); }}>{en ? s.t : s.t.replace(":", "h")}</button>
                    ))}
                  </div>
                ) : <p className="s-modal-note">{L("Plus de créneau libre ce jour-là. Choisissez un autre jour.", "No free slot left that day. Please choose another day.")}</p>}
              </>
            )}
            {(time || started) && (
              <>
                <div className="s-field-row">
                  <label className="s-field"><span>{L("Nom", "Name")}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
                  <label className="s-field"><span>{L("Téléphone", "Phone")}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /><PhoneWhy lang={lang} /></label>
                </div>
                {/* Jury-500 n°127 : l'e-mail (facultatif) pour recevoir la confirmation et un rappel. */}
                <label className="s-field"><span>{L("E-mail", "E-mail")} <em>{L("(facultatif)", "(optional)")}</em></span><input name="email" type="email" autoComplete="email" maxLength={120}
                  placeholder={L("Pour recevoir la confirmation et un rappel", "To receive the confirmation and a reminder")} /></label>
                <label className="s-field"><span>{L("Message", "Message")} <em>{L("(facultatif)", "(optional)")}</em></span><textarea name="message" rows={2} maxLength={300} /></label>
              </>
            )}
            {error && <p className="s-modal-error" role="alert">{error}</p>}
            <button className="s-btn s-btn-full" disabled={sending || !time}>
              {sending ? L("Envoi…", "Sending…") : time && svc ? L(`Réserver · ${svc.name} à ${time.replace(":", "h")}`, `Book · ${svc.name} at ${time}`) : L("Choisissez votre créneau", "Choose your time")}
            </button>
            <p className="s-modal-note">{L("Gratuit et sans engagement. En cas d'empêchement, merci de prévenir.", "Free, no commitment. If you can't make it, please let us know.")}</p>
          </form>
        )}
      </div>
    </div>
  );
}
