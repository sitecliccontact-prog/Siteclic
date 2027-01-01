"use client";

import { PhoneWhy } from "./PhoneWhy";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { friendlyError } from "@/lib/errors";
import { reasonEn } from "@/lib/site/reason-en";
import { isBlocked, parisNowMin, parisToday, sessionDays, slotTimes, toMin, type Sessions } from "@/lib/site/sessions";
import { AddToCalendar, type CalEvent } from "./AddToCalendar";

/* Agenda en ligne (karting, escape game, cours, location…) : le visiteur voit les créneaux et les places restantes,
   puis réserve ses places. Tout est revérifié dans la base au moment de réserver. */

type Taken = { service: string; at_time: string; taken: number };
const preview = (slug?: string) => !slug || slug.startsWith("exemple-");

function chip(iso: string, en: boolean) {
  const d = new Date(`${iso}T12:00:00Z`);
  const loc = en ? "en-GB" : "fr-FR";
  return {
    wd: new Intl.DateTimeFormat(loc, { weekday: "short", timeZone: "UTC" }).format(d).replace(".", ""),
    n: d.getUTCDate(),
    m: new Intl.DateTimeFormat(loc, { month: "short", timeZone: "UTC" }).format(d).replace(".", ""),
    long: new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d),
  };
}

export function SessionAgenda({ slug, brand, sessions, lang }: { slug?: string; brand: string; sessions: Sessions; lang?: string }) {
  // Hors français, les textes fixes de l'agenda sont en anglais.
  const en = Boolean(lang) && lang !== "fr";
  const L = (fr: string, english: string) => (en ? english : fr);
  const days = useMemo(() => sessionDays(sessions), [sessions]);
  const [day, setDay] = useState(() => days.find((d) => !d.closed)?.day ?? days[0]?.day ?? parisToday());
  const [act, setAct] = useState(0);
  const [taken, setTaken] = useState<Taken[]>([]);
  const [loaded, setLoaded] = useState(preview(slug));
  const [pick, setPick] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  // La fenêtre de réservation s'affiche au-dessus de tout le site (pas enfermée dans le cadre de l'agenda).
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preview(slug)) return;
    let alive = true;
    setLoaded(false);
    fetch(`/api/creneaux?slug=${slug}&day=${day}`).then((r) => r.json())
      .then((d) => { if (alive) { setTaken(d.taken ?? []); setLoaded(true); } })
      .catch(() => alive && setLoaded(true));
    return () => { alive = false; };
  }, [slug, day, refresh]);

  const a = sessions.activities[act] ?? sessions.activities[0];
  const closed = days.find((d) => d.day === day)?.closed ?? false;
  const slots = useMemo(() => {
    if (!a) return [];
    const now = day === parisToday() ? parisNowMin() : -1;
    return slotTimes(sessions, a.minutes).map((t) => {
      const used = taken.filter((x) => x.service === a.name && x.at_time === t).reduce((n, x) => n + x.taken, 0);
      const shut = toMin(t) <= now || isBlocked(sessions, day, t);
      return { t, left: shut ? 0 : Math.max(0, a.seats - used), shut };
    });
  }, [a, taken, sessions, day]);
  const open = slots.filter((s) => s.left > 0);

  if (!a || !days.length) return null;
  return (
    <div className="s-agenda" data-r ref={box}>
      {sessions.activities.length > 1 && (
        <div className="s-agenda-acts" role="tablist" aria-label={L("Activité", "Activity")}>
          {sessions.activities.map((x, k) => (
            <button key={k} type="button" role="tab" aria-selected={act === k} className={act === k ? "on" : ""} onClick={() => setAct(k)}>
              <span>{x.name}</span>
              <small>{x.minutes} min{x.price ? ` · ${x.price}` : ""}</small>
            </button>
          ))}
        </div>
      )}
      {sessions.activities.length === 1 && (
        <p className="s-agenda-one"><b>{a.name}</b> · {a.minutes} min{a.price ? ` · ${a.price}` : ""} · {L(`${a.seats} places par session`, `${a.seats} spots per session`)}</p>
      )}
      <div className="s-days" aria-label={L("Le jour", "Day")}>
        {days.map((d) => {
          const c = chip(d.day, en);
          return (
            <button key={d.day} type="button" disabled={d.closed} className={day === d.day ? "on" : ""} onClick={() => setDay(d.day)}
              title={d.closed ? L("Fermé", "Closed") : undefined}>
              <small>{c.wd}</small><b>{c.n}</b><small>{d.closed ? L("fermé", "closed") : c.m}</small>
            </button>
          );
        })}
      </div>
      <p className="s-agenda-day">{chip(day, en).long}</p>
      {closed ? (
        <p className="s-agenda-empty">{L("Fermé ce jour-là. Choisissez un autre jour.", "Closed that day. Please choose another day.")}</p>
      ) : !loaded ? (
        <div className="s-agenda-grid is-loading" aria-busy="true">{slots.slice(0, 8).map((s) => <span key={s.t} />)}</div>
      ) : open.length ? (
        <div className="s-agenda-grid">
          {slots.map((s) => (
            <button key={s.t} type="button" disabled={!s.left} onClick={() => setPick(s.t)}
              className={!s.left ? "is-full" : s.left <= Math.max(2, Math.ceil(a.seats / 4)) ? "is-few" : ""}>
              <b>{en ? s.t : s.t.replace(":", "h")}</b>
              <small>{s.shut ? "—" : s.left ? L(`${s.left} place${s.left > 1 ? "s" : ""}`, `${s.left} left`) : L("Complet", "Full")}</small>
            </button>
          ))}
        </div>
      ) : (
        <p className="s-agenda-empty">{L("Plus de place ce jour-là. Choisissez un autre jour.", "Nothing left that day. Please choose another day.")}</p>
      )}
      {pick && createPortal(
        <SessionDialog slug={slug} brand={brand} day={day} time={pick} activity={act} name={a.name} minutes={a.minutes} price={a.price}
          left={slots.find((s) => s.t === pick)?.left ?? a.seats} en={en} onStale={() => setRefresh((n) => n + 1)}
          onClose={(booked) => { setPick(null); if (booked) setRefresh((n) => n + 1); }} />,
        box.current?.closest(".site") ?? document.body,
      )}
    </div>
  );
}

function SessionDialog(p: {
  slug?: string; brand: string; day: string; time: string; activity: number; name: string; minutes: number; price: string; left: number; en: boolean;
  onClose: (booked: boolean) => void;
  onStale: () => void;
}) {
  const L = (fr: string, english: string) => (p.en ? english : fr);
  const max = Math.min(p.left, 12);
  const [wanted, setPeople] = useState(Math.min(2, max));
  const people = Math.max(1, Math.min(wanted, max));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [cal, setCal] = useState<CalEvent | null>(null);
  const [error, setError] = useState("");
  const c = chip(p.day, p.en);
  const hour = p.en ? p.time : p.time.replace(":", "h");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "");
    setError("");
    if (preview(p.slug)) return setDone(L(`Ceci est un aperçu : une fois le site en ligne, ${p.brand} recevra cette réservation.`, `This is a preview: once the site is live, ${p.brand} will receive this booking.`));
    setBusy(true);
    try {
      const res = await fetch("/api/creneaux", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: p.slug, day: p.day, time: p.time, activity: p.activity, people, name, phone: String(f.get("phone") ?? ""), message: String(f.get("message") ?? "") }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.status === 409) p.onStale(); // Jury 01/01 n°27 : les places restantes sont relues
      if (!res.ok) throw new Error(p.en ? reasonEn(d.error, "Your booking didn't go through. Please call us.") : d.error || "La réservation n'est pas passée.");
      setCal({ title: `${p.name} · ${p.brand}`, day: p.day, time: p.time, minutes: p.minutes });
      setDone(L(
        `C'est réservé, ${name.split(" ")[0]} ! ${people} place${people > 1 ? "s" : ""} · ${p.name}, ${c.wd} ${c.n} ${c.m} à ${hour}. À très vite chez ${p.brand}.`,
        `You're booked, ${name.split(" ")[0]}! ${people} spot${people > 1 ? "s" : ""} · ${p.name}, ${c.wd} ${c.n} ${c.m} at ${hour}. See you soon at ${p.brand}.`,
      ));
    } catch (err) {
      setError(friendlyError(err, L("La réservation n'est pas passée.", "Your booking didn't go through."), p.en));
    } finally {
      setBusy(false);
    }
  }

  const close = () => p.onClose(Boolean(done) && !preview(p.slug));
  return (
    <div className="s-modal" role="dialog" aria-modal="true" aria-label={p.name} onClick={close}>
      <div className="s-modal-panel" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="s-modal-close" onClick={close} aria-label={L("Fermer", "Close")}>×</button>
        {done ? (
          <div className="s-modal-done">
            <p className="s-display s-modal-title">{done}</p>
            {cal && <AddToCalendar ev={cal} en={p.en} />}
            <button type="button" className="s-btn" onClick={close}>{L("Fermer", "Close")}</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="s-eyebrow">{c.long} · {hour}</p>
            <h2 className="s-display s-modal-title">{p.name}</h2>
            <p className="s-modal-note">{p.minutes} min{p.price ? ` · ${p.price} ${L("par personne", "per person")}` : ""} · {L(`${p.left} place${p.left > 1 ? "s" : ""} libre${p.left > 1 ? "s" : ""}`, `${p.left} spot${p.left > 1 ? "s" : ""} left`)}</p>
            <p className="s-order-cat">{L("Nombre de places", "Number of spots")}</p>
            <div className="s-chips">
              {Array.from({ length: max }, (_, k) => k + 1).map((n) => (
                <button key={n} type="button" className={people === n ? "on" : ""} onClick={() => setPeople(n)}>{n}</button>
              ))}
            </div>
            <div className="s-field-row">
              <label className="s-field"><span>{L("Nom", "Name")}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
              <label className="s-field"><span>{L("Téléphone", "Phone")}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /><PhoneWhy lang={L("fr", "en")} /></label>
            </div>
            <label className="s-field"><span>Message <em>{L("(facultatif)", "(optional)")}</em></span><textarea name="message" rows={2} maxLength={300} /></label>
            {error && <p className="s-modal-error" role="alert">{error}</p>}
            <button className="s-btn s-btn-full" disabled={busy || !p.left}>
              {busy ? L("Envoi…", "Sending…") : L(`Réserver ${people} place${people > 1 ? "s" : ""} à ${hour}`, `Book ${people} spot${people > 1 ? "s" : ""} at ${hour}`)}
            </button>
            <p className="s-modal-note">{p.price ? L("Règlement sur place.", "Pay on site.") : L("Gratuit, sans engagement.", "Free, no commitment.")} {L("Merci d'arriver 10 minutes avant. En cas d'empêchement, merci de prévenir.", "Please arrive 10 minutes early. If you can't make it, please let us know.")}</p>
          </form>
        )}
      </div>
    </div>
  );
}
