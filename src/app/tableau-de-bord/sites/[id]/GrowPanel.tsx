"use client";

import { friendlyError } from "@/lib/errors";
import { useEffect, useRef, useState } from "react";
import { uploadPhoto } from "@/lib/site/photos";
import { THEMES } from "@/components/site/themes";
import { applyLook } from "@/lib/site/colors";
import type { SiteContent } from "@/lib/site/schema";
import { dateLong } from "@/lib/site/dates";
import { CINEMA_INTROS, canUpgradeVideo, pickIntro } from "@/lib/site/cinema-intros";
import { FLAVOR_COLORS } from "@/lib/site/flavors";
import { uploadVideo } from "@/lib/site/videos";
import { useDictation } from "@/lib/hooks/useDictation";
import { upcomingHolidays } from "@/lib/site/moments";
import { DEFAULT_ZONES, FESTIVE, FESTIVE_INFO, festiveOn, nextFestive, type FestiveMode, type FestiveZone } from "@/lib/site/festive";
import { motionMarks } from "@/lib/site/motion-marks";
import { grabFrames } from "@/lib/site/video-frames";

/* Fermeture exceptionnelle, carte de fidélité, rendez-vous, « complet ce soir », mini-boutique, posts Instagram, fiche Google. */

type Save = (body: object, ok: string) => Promise<void>;
type P = { id: string; content: SiteContent; busy: boolean; save: Save; onContent?: (c: SiteContent) => void };

const parisDay = (offset = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + offset * 86400000));
const input = "w-full rounded-xl border border-line bg-cream px-3 py-2.5 text-[15px] outline-none focus:border-ink/60";
const primary = "w-full rounded-full bg-clic py-2.5 text-sm font-medium text-onclic disabled:opacity-40";

/** Les cartes de ce fichier, rangées ensuite par ordre d'importance dans DailyPanel. */
export function useGrowCards(p: P) {
  return {
    notice: <NoticeCard key={JSON.stringify(p.content.notice ?? null)} {...p} />,
    holidayHours: <HolidayHoursCard key={JSON.stringify(p.content.specialHours ?? null)} {...p} />,
    cinema: <CinemaCard {...p} />,
    festive: <FestiveCard {...p} />,
    waitlist: <WaitlistCard {...p} />,
    appointments: <AppointmentsCard {...p} />,
    loyalty: <LoyaltyCardOwner {...p} />,
    shop: <ShopCard {...p} />,
    instagram: <InstagramCard {...p} />,
    googleListing: <GoogleCard {...p} />,
  };
}

function Card({ title, text, right, children, hot }: { title: string; text?: string; right?: React.ReactNode; children?: React.ReactNode; hot?: boolean }) {
  return (
    <div className={`rounded-2xl border bg-card p-4 ${hot ? "border-clic/50" : "border-line"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}</p>
          {text && <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function Toggle({ on, label, disabled, onClick }: { on: boolean; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-clic" : "bg-ink/15"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
    </button>
  );
}

/* ---------- Fermeture exceptionnelle / annonce ---------- */

const HOLIDAY_IDEA = "Fermé pour congés, réouverture le …";
/** L'annonce de congés avec le vrai jour de réouverture : le lendemain du dernier jour de fermeture. */
const holidayText = (until: string) => {
  const t = Date.parse(`${until}T12:00:00Z`);
  return Number.isFinite(t) ? HOLIDAY_IDEA.replace("…", dateLong(new Date(t + 86400000).toISOString().slice(0, 10))) : HOLIDAY_IDEA;
};
const NOTICE_IDEAS = ["Fermé exceptionnellement aujourd'hui", HOLIDAY_IDEA, "Ouvert ce dimanche !", "Complet ce soir, merci !"];

function NoticeCard({ content, busy, save }: P) {
  const live = content.notice?.text && (!content.notice.until || content.notice.until >= parisDay()) ? content.notice : null;
  const [text, setText] = useState(live?.text ?? "");
  const [from, setFrom] = useState(live?.from ?? parisDay());
  const [until, setUntil] = useState(live?.until ?? parisDay());
  // Jury-500 n°209 : « Fermé » bloque vraiment les réservations, rendez-vous et commandes (site, assistant, téléphone).
  const [closed, setClosed] = useState(live?.closed ?? false);
  const pick = (t: string) => { setText(t === HOLIDAY_IDEA ? holidayText(until) : t); setClosed(/^fermé/i.test(t)); };
  // Le jour de réouverture suit la date choisie, tant que le commerçant n'a pas réécrit la phrase.
  const changeUntil = (d: string) => { if (text === holidayText(until)) setText(holidayText(d)); setUntil(d); };
  return (
    <Card hot={Boolean(live)} title="Fermeture exceptionnelle ou annonce"
      text="Un bandeau en haut de votre site, en un mot. Il disparaît tout seul après la date choisie."
      right={live ? <span className="flex items-center gap-1.5 text-xs text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />En ligne</span> : undefined}>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {NOTICE_IDEAS.map((t) => (
          <button key={t} type="button" onClick={() => pick(t)} className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:text-ink">{t}</button>
        ))}
      </div>
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Votre annonce" className={`${input} mt-2`} />
      <label className="mt-3 flex items-start gap-3 rounded-xl border border-line p-3 text-sm">
        <input type="checkbox" checked={closed} onChange={(e) => setClosed(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[var(--color-clic)]" />
        <span><span className="font-medium text-ink">Nous sommes fermés</span><br /><span className="text-xs text-muted">Personne ne peut réserver, prendre rendez-vous ou commander ces jours-là : ni sur le site, ni avec l&apos;assistant, ni au téléphone.</span></span>
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
        {closed && (
          <label className="flex items-center gap-2">Fermé du
            <input type="date" value={from} min={parisDay()} onChange={(e) => { setFrom(e.target.value); if (until < e.target.value) changeUntil(e.target.value); }} className="rounded-xl border border-line bg-cream px-3 py-2 text-ink" />
          </label>
        )}
        <label className="flex items-center gap-2">{closed ? "au" : "Jusqu'au"}
          <input type="date" value={until} min={closed ? from : parisDay()} onChange={(e) => changeUntil(e.target.value)} className="rounded-xl border border-line bg-cream px-3 py-2 text-ink" />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" disabled={busy || !text.trim() || !until || text.includes("le …")}
          onClick={() => save({ notice: { text: text.trim(), until, ...(closed ? { closed: true, from } : {}) } }, closed ? "Fermeture en ligne ✓ : réservations bloquées ces jours-là" : "Bandeau en ligne ✓")} className={primary}>
          {live ? "Mettre à jour le bandeau" : "Afficher le bandeau"}
        </button>
        {live && <button type="button" disabled={busy} onClick={() => { setText(""); setClosed(false); void save({ notice: null }, "Bandeau retiré."); }} className="text-sm text-muted underline underline-offset-4">Retirer</button>}
      </div>
    </Card>
  );
}

/* ---------- Horaires des fêtes et jours fériés ---------- */

type DayHours = { date: string; time: string; label: string };

function HolidayHoursCard({ content, busy, save }: P) {
  const today = parisDay();
  const saved = (content.specialHours ?? []).filter((h) => h.date >= today);
  const [rows, setRows] = useState<DayHours[]>(saved.map((h) => ({ date: h.date, time: h.time, label: h.label ?? "" })));
  const ideas = upcomingHolidays(today).filter((h) => !rows.some((r) => r.date === h.date)).slice(0, 6);
  const dirty = JSON.stringify(rows) !== JSON.stringify(saved.map((h) => ({ date: h.date, time: h.time, label: h.label ?? "" })));
  const set = (i: number, patch: Partial<DayHours>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const add = (h: DayHours) => setRows((r) => [...r, h].sort((a, b) => a.date.localeCompare(b.date)));
  const valid = rows.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.time.trim());
  return (
    <Card hot={saved.length > 0} title="Horaires des fêtes et jours fériés"
      text="Noël, jour de l'an, jours fériés : vos clients voient vos horaires de ces jours-là, la pastille « Ouvert » en tient compte, et l'assistant les connaît. Chaque jour disparaît tout seul une fois passé."
      right={saved.length > 0 ? <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{saved.length} jour{saved.length > 1 ? "s" : ""}</span> : undefined}>
      {ideas.length > 0 && (
        <>
          <p className="mt-3 text-xs text-muted">Ajouter en un geste :</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {ideas.map((h) => (
              <button key={h.date} type="button" onClick={() => add({ date: h.date, time: h.usual, label: h.label })}
                className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-clic/60 hover:text-ink">
                + {h.label} <span className="opacity-85">{h.date.slice(8, 10)}/{h.date.slice(5, 7)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {rows.length > 0 && (
        <ul className="mt-3 space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="rounded-xl border border-line bg-ink/[0.03] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium first-letter:uppercase">
                  {/^\d{4}-\d{2}-\d{2}$/.test(r.date) ? dateLong(r.date) : "Choisissez le jour"}
                  {r.label && <span className="ml-2 text-xs font-normal text-muted">{r.label}</span>}
                </p>
                <button type="button" aria-label="Retirer ce jour" onClick={() => setRows((x) => x.filter((_, k) => k !== i))}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/10 hover:text-ink">×</button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input type="date" value={r.date} min={today} onChange={(e) => set(i, { date: e.target.value })}
                  className="rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink" />
                <button type="button" onClick={() => set(i, { time: "Fermé" })}
                  className={`rounded-full px-3 py-1.5 text-xs ${/^ferm/i.test(r.time) ? "bg-clic text-onclic" : "border border-line text-muted"}`}>Fermé</button>
                <input value={/^ferm/i.test(r.time) ? "" : r.time} onChange={(e) => set(i, { time: e.target.value })} maxLength={60}
                  placeholder="ou les heures, ex. 9h – 16h" className="w-full min-w-0 rounded-xl border border-line bg-cream px-3 py-2 text-sm outline-none focus:border-ink/60" />
              </div>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => add({ date: today, time: "Fermé", label: "" })}
        className="mt-3 text-sm font-medium text-clic">+ Un autre jour</button>
      {(dirty || rows.length > 0) && (
        <button type="button" disabled={busy || !dirty || !valid}
          onClick={() => save({ specialHours: rows.map((r) => ({ date: r.date, time: r.time.trim(), label: r.label })) }, rows.length ? "Horaires des fêtes en ligne ✓" : "Horaires des fêtes retirés.")}
          className={`${primary} mt-3`}>
          {dirty ? "Enregistrer ces horaires" : "Horaires à jour"}
        </button>
      )}
    </Card>
  );
}

/* ---------- Mode cinéma ---------- */

const CINEMA_LOOKS = [
  { id: "elegance", label: "✨ Élégance", hint: "Les photos s'ouvrent en rond, comme une loupe, avec des titres qui montent doucement. Idéal pour un restaurant, une cave, une boutique, un institut." },
  { id: "energie", label: "⚡ Énergie", hint: "Repères d'écran, gros titres en capitales et rideau de lumière entre les photos. Idéal pour un burger, un bar, un karting, une salle de sport." },
  { id: "magazine", label: "📰 Magazine", hint: "Page claire comme un beau magazine : un grand mot avec votre photo glissée entre les lettres, des petites photos dans la phrase, puis chaque photo grandit jusqu'à remplir l'écran. Idéal pour une boutique, un fleuriste, un salon, un gîte." },
] as const;

const CINEMA_TRANSITION_LABELS = [
  ["auto", "Selon le style"], ["rond", "◯ En rond"], ["rideau", "▤ Rideau de lumière"], ["portes", "▥ Portes"], ["zoom", "⊕ Plongée"], ["fondu", "◐ Fondu"], ["carte", "▢ Photo qui grandit"], ["decoupage", "▦ Découpage"],
] as const;
const CINEMA_SPEED_LABELS = [["lente", "Lente"], ["normale", "Normale"], ["rapide", "Rapide"]] as const;

/** Durée habituelle d'un tournage (Veo 3.1 Fast, 6 s en 1080p), en secondes. */
const VIDEO_EST = 95;

/** Avancement estimé (0-99) d'après le temps écoulé : rapide au début, puis s'approche doucement de la fin. */
function videoPercent(elapsed: number, step: "queue" | "shoot" | "store") {
  if (step === "store") return 96 + Math.min(3, elapsed / 60);
  if (step === "queue") return Math.min(12, 4 + elapsed / 4);
  if (elapsed <= VIDEO_EST) return 8 + (82 * elapsed) / VIDEO_EST;
  return 90 + 8 * (1 - Math.exp(-(elapsed - VIDEO_EST) / 45));
}

/** L'écran d'attente du tournage : anneau qui se remplit, pourcentage, temps restant et étapes. */
function VideoProgress({ at, step, position, done }: { at: string; step: "queue" | "shoot" | "store"; position?: number; done: boolean }) {
  const start = Date.parse(at) || Date.now();
  // L'heure n'est lue qu'après l'affichage (sinon le serveur et le téléphone ne montreraient pas le même chiffre).
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, []);
  const elapsed = now === null ? 0 : Math.max(0, (now - start) / 1000);
  const pct = done ? 100 : Math.floor(videoPercent(elapsed, step));
  const left = Math.max(0, Math.round(VIDEO_EST - elapsed));
  const eta = done ? "C'est prêt !"
    : step === "queue" ? (position ? `En file d'attente (${position} avant vous)` : "En file d'attente…")
    : step === "store" ? "Mise en place sur votre site…"
    : left > 60 ? `Encore environ ${Math.ceil(left / 60)} min ${left % 60 ? `${String(left % 60).padStart(2, "0")} s` : ""}`.trim()
    : left > 5 ? `Encore environ ${left} s` : "Dernières retouches…";
  const steps = [
    { label: "Scénario écrit par l'IA", on: true, ok: true },
    { label: "Tournage de la vidéo", on: pct >= 8, ok: pct >= 90 },
    { label: "Montage et lumière", on: pct >= 60, ok: pct >= 96 },
    { label: "Mise en place sur votre site", on: pct >= 90, ok: done },
  ];
  const R = 52, C = 2 * Math.PI * R;

  return (
    <div className="relative mt-3 overflow-hidden rounded-2xl border border-clic/30 bg-cream p-4 text-ink" role="status" aria-live="polite">
      <style>{`
        @keyframes vp-scan { 0% { transform: translateX(-120%) skewX(-12deg); } 100% { transform: translateX(420%) skewX(-12deg); } }
        @keyframes vp-glow { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
        @keyframes vp-film { from { background-position: 0 0; } to { background-position: 28px 0; } }
        @keyframes vp-dot { 0%,80%,100% { opacity: .2; } 40% { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { .vp-anim { animation: none !important; } }
      `}</style>
      {/* Halo orange qui respire derrière l'anneau */}
      <div className="vp-anim pointer-events-none absolute left-1/2 top-6 h-40 w-40 -translate-x-1/2 rounded-full bg-clic/30 blur-3xl" style={{ animation: "vp-glow 2.6s ease-in-out infinite" }} />
      {/* Pellicule qui défile en haut */}
      <div className="vp-anim absolute inset-x-0 top-0 h-2 opacity-40" style={{ backgroundImage: "repeating-linear-gradient(90deg, #ff5b1f 0 14px, transparent 14px 28px)", animation: "vp-film 0.8s linear infinite" }} />

      <div className="relative mx-auto grid h-36 w-36 place-items-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90">
          <defs>
            <linearGradient id="vp-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffb36b" />
              <stop offset="100%" stopColor="#ff5b1f" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(58,23,11,.14)" strokeWidth="6" />
          <circle cx="60" cy="60" r={R} fill="none" stroke="url(#vp-grad)" strokeWidth="6" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} style={{ transition: "stroke-dashoffset .6s ease", filter: "drop-shadow(0 0 6px rgba(255,91,31,.7))" }} />
        </svg>
        <div className="relative overflow-hidden text-center">
          <p className="text-4xl font-semibold tabular-nums tracking-tight">{pct}<span className="text-lg text-muted">%</span></p>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted">{done ? "Terminé" : step === "queue" ? "En attente" : step === "store" ? "Rangement" : "Tournage"}</p>
        </div>
      </div>

      <p className="relative mt-3 text-center text-sm font-medium">
        {eta}
        {!done && <span className="ml-0.5">{[0, 1, 2].map((k) => <span key={k} className="vp-anim inline-block" style={{ animation: `vp-dot 1.2s ${k * 0.2}s infinite` }}>.</span>)}</span>}
      </p>

      {/* Barre fine avec reflet qui passe */}
      <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#ffb36b] to-clic" style={{ width: `${pct}%`, transition: "width .6s ease" }} />
        <div className="vp-anim absolute inset-y-0 left-0 w-1/4 bg-ink/30 blur-sm" style={{ animation: "vp-scan 1.8s ease-in-out infinite" }} />
      </div>

      <ul className="relative mt-4 space-y-2">
        {steps.map((s) => (
          <li key={s.label} className={`flex items-center gap-2.5 text-xs transition-opacity duration-500 ${s.on ? "opacity-100" : "opacity-35"}`}>
            <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] ${s.ok ? "border-clic bg-clic text-onclic" : s.on ? "border-clic text-clic" : "border-ink/25 text-muted"}`}>
              {s.ok ? "✓" : s.on ? <span className="vp-anim h-1.5 w-1.5 rounded-full bg-clic" style={{ animation: "vp-glow 1s ease-in-out infinite" }} /> : ""}
            </span>
            <span className={s.ok ? "text-muted" : "text-ink"}>{s.label}</span>
          </li>
        ))}
      </ul>
      {!done && <p className="relative mt-4 text-center text-[11px] text-muted">Vous pouvez continuer à modifier votre site pendant ce temps.</p>}
    </div>
  );
}

/** La vidéo d'ouverture faite par l'IA : le commerçant décrit (ou dit) ce qu'il veut voir. */
function AiVideoBox({ id, content, busy, onContent }: P) {
  const ai = content.cinema?.aiIntro;
  const [wish, setWish] = useState(ai?.prompt ?? "");
  const [fromPhoto, setFromPhoto] = useState(false);
  const [quality, setQuality] = useState<"essai" | "max">("essai");
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const voice = useDictation(setWish);
  // Toucher l'aperçu de la vidéo : sa description revient dans la case, pour la modifier.
  const [editBase, setEditBase] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  function editVideo() {
    const old = ai?.prompt ?? "";
    setWish(old);
    setEditBase(old || null);
    setMsg(old ? "Voici la description de cette vidéo. Changez ce que vous voulez (à l'écrit ou avec « 🎤 Dire ce que je veux changer »), puis « Refaire une vidéo »." : "");
    boxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const pending = ai?.status === "pending";
  const upgrading = pending && Boolean(ai?.upgrade);
  const upgradable = Boolean(ai && canUpgradeVideo(ai));
  const hasPhoto = content.photos.some((u) => /^https:\/\//.test(u));

  const [phase, setPhase] = useState<{ step: "queue" | "shoot" | "store"; position?: number }>({ step: "shoot" });
  const [done, setDone] = useState(false);

  // Mots calés sur la vidéo (11/12) : quand la vidéo est prête, l'IA la regarde une fois (une vingtaine de petites images)
  // et note à quel moment chaque élément apparaît vraiment. Les mots du site tombent alors pile avec l'image.
  const calibrated = useRef("");
  const [calib, setCalib] = useState<"" | "run" | "fail">("");
  useEffect(() => {
    const n = ai?.labels?.filter((l) => l.trim()).length ?? 0;
    const key = `${ai?.src}|${ai?.labels?.join("|")}`;
    if (ai?.status !== "ready" || !ai.src || n < 2 || n !== ai.labels?.length || ai.marks?.length === n || calibrated.current === key) return;
    const src = ai.src;
    calibrated.current = key;
    setCalib("run");
    (async () => {
      const { dur, frames, motion } = await grabFrames(src);
      // Où ça bouge dans la vidéo (sans IA) : indice pour l'IA, et repli si elle ne répond pas.
      const hint = motionMarks(motion.times, motion.diffs, dur, n);
      const res = await fetch(`/api/sites/${id}/video-intro/caler`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ src, dur, frames, ...(hint ? { motion: hint } : {}) }) });
      const data = (await res.json().catch(() => null)) as { content?: SiteContent | null } | null;
      if (!res.ok || !data?.content) throw new Error(`réponse ${res.status}`);
      onContent?.(data.content);
      setCalib("");
    })().catch((err) => { console.warn("Mots calés sur la vidéo : pas cette fois", err); setCalib("fail"); });
  }, [ai?.status, ai?.src, ai?.labels, ai?.marks, id, onContent]);

  // Pendant le tournage, on regarde toutes les 5 secondes où en est la vidéo.
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(async () => {
      const res = await fetch(`/api/sites/${id}/video-intro`).catch(() => null);
      const data = (await res?.json().catch(() => null)) as { content?: SiteContent; pending?: boolean; failed?: boolean; error?: string; phase?: "queue" | "shoot"; position?: number } | null;
      if (data?.error) { setPhase({ step: "store" }); setMsg(`${data.error} On réessaie automatiquement…`); }
      else if (data?.pending) { setPhase({ step: data.phase ?? "shoot", position: data.position }); setMsg(""); }
      if (data?.content && !data.pending) {
        const st = data.content.cinema?.aiIntro?.status;
        if (data.failed && st === "ready") {
          onContent?.(data.content);
          setMsg("La qualité max n'a pas réussi cette fois. Votre essai reste en place, vous pouvez réessayer.");
        } else if (st === "ready") {
          // On montre 100 % une seconde avant d'afficher la vidéo.
          setDone(true);
          setTimeout(() => { setDone(false); onContent?.(data.content!); }, 1400);
          setMsg(upgrading ? "Votre vidéo est maintenant en qualité max ✓ Faites défiler l'aperçu pour la voir." : "Votre vidéo est prête ✓ Faites défiler l'aperçu pour la voir.");
        } else {
          onContent?.(data.content);
          setMsg("L'IA n'a pas réussi cette vidéo. Essayez une autre phrase.");
        }
      }
    }, 5000);
    return () => clearInterval(t);
  }, [pending, upgrading, id, onContent]);

  async function own(file: File | undefined) {
    if (!file) return;
    setSending(true);
    setMsg("Envoi de votre vidéo…");
    try {
      const src = await uploadVideo(file, "intro");
      const res = await fetch(`/api/sites/${id}/video-intro`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ src }) });
      const data = (await res.json().catch(() => null)) as { content?: SiteContent; error?: string } | null;
      if (!res.ok || !data?.content) throw new Error(data?.error || "La vidéo n'a pas pu être enregistrée.");
      onContent?.(data.content);
      setMsg("Votre vidéo ouvre maintenant votre site ✓ Faites défiler l'aperçu pour la voir.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "La vidéo n'a pas pu être envoyée.");
    } finally {
      setSending(false);
    }
  }

  // Évite les lancements par erreur : premier toucher = « Toucher encore pour lancer », le second lance.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  const [stopping, setStopping] = useState(false);
  async function stopVideo() {
    setStopping(true);
    const res = await fetch(`/api/sites/${id}/video-intro?stop=1`, { method: "DELETE" }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { content?: SiteContent; stopped?: string; error?: string } | null;
    setStopping(false);
    if (!res?.ok || !data?.content) { setMsg(data?.error ?? "Arrêt impossible. Réessayez."); return; }
    onContent?.(data.content);
    // Le crédit n'est jamais rendu : les images et la demande de tournage sont déjà payées au service vidéo.
    setMsg("Vidéo arrêtée ✓ Votre ancienne vidéo reste en place. Le crédit utilisé pour cette vidéo n'est pas rendu.");
  }

  async function create(upgrade = false) {
    setSending(true);
    setMsg("");
    try {
      const body = upgrade ? { upgrade: true } : { wish: wish.trim(), fromPhoto, quality };
      const res = await fetch(`/api/sites/${id}/video-intro`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json().catch(() => null)) as { content?: SiteContent; error?: string } | null;
      if (!res.ok || !data?.content) throw new Error(data?.error || "La vidéo n'a pas pu être lancée.");
      onContent?.(data.content);
      setMsg("");
      setEditBase(null);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "La vidéo n'a pas pu être lancée.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-clic/40 bg-clic/5 p-3">
      <p className="text-sm font-medium">🎬 Votre vidéo d&apos;ouverture</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted">Dites ce que vous voulez voir, l&apos;IA tourne une vraie vidéo de 6 secondes (8 secondes quand un produit se monte couche par couche) qui ouvre votre site. Plus vous êtes précis (ordre des images, couleurs, ingrédients), plus elle sera fidèle. Le nom de chaque élément s&apos;affiche pendant qu&apos;on descend. Crédits vidéo dans l&apos;onglet « Packs » (dès 3 €), 3 vidéos qualité max comprises dans la formule Premium.</p>
      <div ref={boxRef} className="relative mt-2 scroll-mt-24">
        {editBase !== null && <p className="mb-1 text-[11px] font-medium text-clic">✏️ Vous modifiez votre vidéo actuelle</p>}
        <textarea value={wish} onChange={(e) => setWish(e.target.value.slice(0, 2000))} rows={wish.length > 200 ? 8 : 3} disabled={pending}
          placeholder={voice.listening ? "Je vous écoute…" : "Ex. : un burger grillé à la flamme, le fromage qui fond, des étincelles"}
          className="w-full resize-none rounded-xl border border-line bg-cream px-3 py-2.5 pr-12 pb-10 text-[15px] outline-none focus:border-ink/60" />
        {voice.supported && !pending && (
          <button type="button" onClick={() => (voice.listening ? voice.stop() : voice.start(wish, "long"))}
            aria-label={voice.listening ? "Arrêter la dictée" : "Dire ma vidéo"}
            className={`absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full border transition ${voice.listening ? "border-clic bg-clic text-onclic" : "border-line text-muted hover:text-ink"}`}>
            {voice.listening ? "■" : "🎤"}
          </button>
        )}
        {wish && !pending && !voice.listening && (
          <button type="button" onClick={() => { setWish(""); setEditBase(null); }} aria-label="Effacer la description"
            className="absolute bottom-3 right-2 rounded-full border border-line bg-cream px-2.5 py-1 text-[11px] text-muted hover:border-red-400 hover:text-red-600">
            🗑 Effacer
          </button>
        )}
      </div>
      {wish.length > 150 && <p className="mt-1 text-right text-[10px] text-muted">{wish.length} / 2000</p>}
      {!pending && <WishWriter id={id} wish={wish} setWish={setWish} editBase={editBase} />}
      {hasPhoto && !pending && (
        <label className="mt-2 flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={fromPhoto} onChange={(e) => setFromPhoto(e.target.checked)} />
          Partir de ma 1re photo (l&apos;IA la fait bouger)
        </label>
      )}
      {!pending && !done && (
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Qualité de la vidéo">
          {([["essai", "Essai · 1 crédit", "Pour tester l'idée, qualité normale"], ["max", "Qualité max · 3 crédits", "La version finale, très nette"]] as const).map(([k, t, d]) => (
            <button key={k} type="button" role="radio" aria-checked={quality === k} onClick={() => setQuality(k)}
              className={`rounded-xl border px-3 py-2 text-left transition ${quality === k ? "border-clic bg-clic/10" : "border-line"}`}>
              <span className="block text-xs font-medium">{t}</span>
              <span className="block text-[10px] leading-snug text-muted">{d}</span>
            </button>
          ))}
        </div>
      )}
      {pending || done ? (
        <>
          <VideoProgress at={ai?.at ?? ""} step={phase.step} position={phase.position} done={done} />
          {pending && !done && (
            <button type="button" disabled={stopping} onClick={stopVideo}
              className="mt-2 w-full rounded-full border border-red-400/70 py-2 text-sm font-medium text-red-600 disabled:opacity-40">
              {stopping ? "Arrêt…" : "✖ Arrêter cette vidéo"}
            </button>
          )}
          {pending && !done && <p className="mt-1 text-[10px] leading-snug text-muted">Attention : une vidéo arrêtée compte quand même ses crédits (ils ne sont pas rendus).</p>}
        </>
      ) : (
        <button type="button" disabled={busy || sending || wish.trim().length < 3}
          onClick={() => { if (!armed) { setArmed(true); return; } setArmed(false); void create(); }}
          className={`mt-2 w-full rounded-full py-2.5 text-sm font-medium transition disabled:opacity-40 ${armed ? "bg-ink text-cream ring-2 ring-clic" : "bg-clic text-onclic"}`}>
          {sending ? "L'IA prépare le tournage…" : armed ? `Toucher encore pour lancer · ${quality === "max" ? "3 crédits" : "1 crédit"}` : ai?.status === "ready" ? "Refaire une vidéo" : "Créer ma vidéo"}
        </button>
      )}
      <label className={`mt-2 block w-full cursor-pointer rounded-full border border-line py-2.5 text-center text-sm font-medium ${sending || pending ? "pointer-events-none opacity-40" : ""}`}>
        📁 Ou mettre ma propre vidéo (gratuit)
        <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden"
          onChange={(e) => { own(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <p className="mt-1 text-[11px] leading-relaxed text-muted">Une vidéo de votre galerie, en hauteur, 5 à 10 secondes, sans texte (50 Mo max).</p>
      {msg && <p className="mt-2 text-xs text-muted">{msg}</p>}
      {upgrading && <p className="mt-2 text-xs text-muted">✨ Passage en qualité max : votre essai reste sur le site en attendant.</p>}
      {(ai?.status === "ready" || upgrading) && ai?.src && (
        <div className="mt-3 flex items-start gap-3">
          <button type="button" onClick={editVideo} disabled={pending} aria-label="Modifier cette vidéo" className="group relative w-32 shrink-0 overflow-hidden rounded-xl">
            <video src={ai.src} muted loop autoPlay playsInline className="aspect-[9/16] w-full object-cover" />
            <span className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-black/70 py-1 text-center text-[11px] font-medium text-white group-hover:bg-clic">✏️ Modifier</span>
          </button>
          {upgradable && !pending && (
            <div className="min-w-0 flex-1 rounded-xl border border-clic/40 bg-cream p-2.5">
              <p className="text-xs font-medium">Content de cet essai ?</p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                {ai.veo ? "On la refait en très net (1080p) avec exactement le même texte et les mêmes images de départ et d'arrivée : le résultat reste le plus proche possible." : "On la refait en très net (1080p) avec la même description. Cet essai est ancien : le résultat peut changer un peu."}
                {" "}Votre essai reste en ligne en attendant.
              </p>
              <button type="button" disabled={busy || sending} onClick={() => create(true)}
                className="mt-2 w-full rounded-full bg-clic px-3 py-2 text-xs font-medium text-onclic disabled:opacity-40">
                {sending ? "Lancement…" : "✨ Passer en Qualité max · 3 crédits"}
              </button>
            </div>
          )}
        </div>
      )}
      {ai?.status === "ready" && ai.src && <IntroWords key={(ai.labels ?? []).join("|")} id={id} labels={ai.labels ?? []} onContent={onContent}
        sync={calib === "run" ? "run" : ai.marks?.length && ai.marks.length === ai.labels?.length ? "ok" : calib === "fail" ? "fail" : ""} />}
      <MyVideos id={id} content={content} onContent={onContent} onEdit={(prompt) => { setWish(prompt); setEditBase(prompt || null); boxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />
    </div>
  );
}

/** « Mes vidéos » : toutes les anciennes vidéos sont gardées. On choisit celle qui est sur le site ; on supprime seulement si on veut. */
function MyVideos({ id, content, onContent, onEdit }: { id: string; content: SiteContent; onContent?: (c: SiteContent) => void; onEdit: (prompt: string) => void }) {
  const cur = content.cinema?.aiIntro;
  const list = (content.cinema?.library ?? []).filter((v) => v.src && v.src !== cur?.src);
  const [busy, setBusy] = useState("");
  const [armed, setArmed] = useState("");
  const [msg, setMsg] = useState("");
  // Une fois : on retrouve les vidéos faites avant « Mes vidéos » (encore rangées chez nous).
  useEffect(() => {
    const key = `vf-lost-${id}`;
    if (typeof window === "undefined" || sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    fetch(`/api/sites/${id}/video-intro?library=1`).then((r) => r.json()).then((d: { content?: SiteContent; found?: number }) => {
      if (d.found && d.content) { onContent?.(d.content); setMsg(`${d.found} ancienne${d.found > 1 ? "s" : ""} vidéo${d.found > 1 ? "s" : ""} retrouvée${d.found > 1 ? "s" : ""} ✓`); }
    }).catch(() => {});
  }, [id, onContent]);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(""), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  async function act(src: string, how: "use" | "del") {
    setBusy(src);
    setMsg("");
    const res = how === "use"
      ? await fetch(`/api/sites/${id}/video-intro`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ use: src }) }).catch(() => null)
      : await fetch(`/api/sites/${id}/video-intro?lib=${encodeURIComponent(src)}`, { method: "DELETE" }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { content?: SiteContent; error?: string } | null;
    setBusy("");
    if (!res?.ok || !data?.content) { setMsg(data?.error ?? "Ça n'a pas marché. Réessayez."); return; }
    onContent?.(data.content);
    setMsg(how === "use" ? "Cette vidéo ouvre maintenant votre site ✓ L'autre est gardée ici." : "Vidéo supprimée.");
  }
  if (!list.length && !msg) return null;
  return (
    <div className="mt-4 border-t border-line pt-3">
      <p className="text-sm font-medium">🎞 Mes vidéos</p>
      <p className="mt-0.5 text-[11px] leading-snug text-muted">Toutes vos anciennes vidéos sont gardées ici. Choisissez celle qui ouvre votre site.</p>
      {msg && <p className="mt-1.5 text-xs text-muted">{msg}</p>}
      <div className="mt-2 flex gap-2.5 overflow-x-auto pb-1">
        {list.map((v) => (
          <div key={v.src} className="w-32 shrink-0">
            <video src={`${v.src}#t=0.5`} muted playsInline preload="metadata" loop
              onMouseEnter={(e) => void e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()}
              onClick={(e) => (e.currentTarget.paused ? void e.currentTarget.play().catch(() => {}) : e.currentTarget.pause())}
              className="aspect-[9/16] w-full rounded-xl bg-black object-cover" />
            <p className="mt-1 truncate text-[10px] text-muted">{v.at ? new Date(v.at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : ""}{v.quality === "max" ? " · Qualité max" : v.quality === "essai" ? " · Essai" : ""}</p>
            <button type="button" disabled={!!busy || cur?.status === "pending"} onClick={() => act(v.src, "use")}
              className="mt-1 w-full rounded-full bg-clic px-2 py-1.5 text-[11px] font-medium text-onclic disabled:opacity-40">
              {busy === v.src ? "…" : "Mettre sur le site"}
            </button>
            <div className="mt-1 flex gap-1">
              {v.prompt && (
                <button type="button" onClick={() => onEdit(v.prompt)} className="flex-1 rounded-full border border-line px-1 py-1 text-[10px]">✏️ Reprendre</button>
              )}
              <button type="button" disabled={!!busy} onClick={() => (armed === v.src ? (setArmed(""), void act(v.src, "del")) : setArmed(v.src))}
                className={`flex-1 rounded-full border px-1 py-1 text-[10px] ${armed === v.src ? "border-red-500 bg-red-500 text-white" : "border-line text-muted"}`}>
                {armed === v.src ? "Sûr ?" : "🗑"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** « ✨ L'IA écrit ma description » : l'idée dite en vrac devient une description précise, plan par plan. */
function WishWriter({ id, wish, setWish, editBase }: { id: string; wish: string; setWish: (v: string) => void; editBase?: string | null }) {
  const [state, setState] = useState<"" | "busy">("");
  const [msg, setMsg] = useState("");
  const [before, setBefore] = useState<string | null>(null);
  // « 🎤 Parler à l'IA » : on parle librement, comme à quelqu'un ; dès qu'on a fini, l'IA écrit la description.
  const talking = useRef(false);
  // En modification : on garde la description, la voix dit seulement ce qu'il faut changer.
  const keep = useRef<string | null>(null);
  const [heard, setHeard] = useState("");
  const talk = useDictation((t) => (keep.current ? setHeard(t) : setWish(t)), (said) => {
    if (!talking.current) return;
    talking.current = false;
    const base = keep.current;
    keep.current = null;
    setHeard("");
    if (said.trim().length >= 3) void write(said, base ?? undefined);
  });
  async function write(idea = wish, base?: string) {
    setState("busy");
    setMsg("");
    const res = await fetch(`/api/sites/${id}/video-intro/ecrire`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idea: idea.trim(), base: base?.slice(0, 2000) }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { text?: string; left?: number | null; error?: string } | null;
    setState("");
    if (!res?.ok || !data?.text) { setMsg(data?.error ?? "L'IA ne répond pas. Réessayez."); return; }
    setBefore(base ?? idea);
    setWish(data.text);
    const left = typeof data.left === "number" ? ` Il vous reste ${data.left} aide${data.left > 1 ? "s" : ""}.` : "";
    setMsg(`Voilà votre description ✓ Relisez-la, changez ce que vous voulez, puis « Créer ma vidéo ».${left}`);
  }
  return (
    <div className="mt-2 rounded-xl border border-dashed border-clic/50 bg-cream/60 p-2.5">
      <p className="text-[11px] leading-snug text-muted">💡 Parlez à l&apos;IA comme à quelqu&apos;un : racontez votre vidéo comme elle vient, même en vrac. Quand vous avez fini, elle écrit une description précise, plan par plan, comme un pro.</p>
      {talk.supported && (
        <button type="button" disabled={state === "busy"}
          onClick={() => {
            if (talk.listening) return talk.stop();
            talking.current = true;
            if (editBase && wish.trim().length >= 3) keep.current = wish; else { keep.current = null; setWish(""); }
            talk.start("", "long");
          }}
          className={`mt-2 flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium transition disabled:opacity-40 ${talk.listening ? "bg-clic text-onclic" : "border border-clic text-ink"}`}>
          {talk.listening ? <><span className="h-2 w-2 animate-pulse rounded-full bg-white" /> Je vous écoute… appuyez quand vous avez fini</> : editBase && wish.trim().length >= 3 ? "🎤 Dire ce que je veux changer" : "🎤 Parler à l'IA"}
        </button>
      )}
      {heard && <p className="mt-1.5 rounded-lg bg-cream px-2.5 py-1.5 text-[12px] italic text-ink/80">« {heard} »</p>}
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => write()} disabled={state === "busy" || talk.listening || wish.trim().length < 3}
          className="rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-cream disabled:opacity-40">
          {state === "busy" ? "L'IA écrit…" : "✨ L'IA écrit ma description"}
        </button>
        {before !== null && (
          <button type="button" onClick={() => { setWish(before); setBefore(null); setMsg(""); }} className="rounded-full border border-line px-3 py-1.5 text-xs">↩ Remettre mon texte</button>
        )}
      </div>
      {msg && <p className="mt-1.5 text-[11px] text-muted">{msg}</p>}
    </div>
  );
}

/** Les mots qui s'affichent un par un pendant la vidéo (trouvés par l'IA, modifiables). */
function IntroWords({ id, labels, onContent, sync }: { id: string; labels: string[]; onContent?: (c: SiteContent) => void; sync: "" | "run" | "ok" | "fail" }) {
  const [text, setText] = useState(labels.join(", "));
  const [state, setState] = useState("");
  async function save() {
    setState("…");
    const list = text.split(",").map((w) => w.trim().slice(0, 40)).filter(Boolean).slice(0, 8);
    const res = await fetch(`/api/sites/${id}/video-intro`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ labels: list }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { content?: SiteContent; error?: string } | null;
    if (res?.ok && data?.content) { onContent?.(data.content); setState("Enregistré ✓"); } else setState(data?.error ?? "Enregistrement impossible.");
  }
  return (
    <div className="mt-3">
      <p className="text-xs font-medium">Mots qui s&apos;affichent pendant la vidéo</p>
      <p className="text-[11px] text-muted">Dans l&apos;ordre, séparés par des virgules (8 max). Laissez vide pour n&apos;en mettre aucun.</p>
      <input value={text} onChange={(e) => setText(e.target.value.slice(0, 340))} placeholder="Pain brioché, Avocat, Salade, Tomate, Oignons, Steak, Poulet"
        className="mt-1.5 w-full rounded-xl border border-line bg-cream px-3 py-2 text-sm outline-none focus:border-ink/60" />
      <div className="mt-1.5 flex items-center gap-2">
        <button type="button" onClick={save} disabled={text === labels.join(", ")} className="rounded-full border border-line px-4 py-1.5 text-xs font-medium disabled:opacity-40">Enregistrer les mots</button>
        {state && <span className="text-[11px] text-muted">{state}</span>}
      </div>
      {labels.length > 1 && sync && (
        <p className={`mt-1.5 text-[11px] ${sync === "ok" ? "text-emerald-600" : "text-muted"}`}>
          {sync === "run" ? "⏳ L'IA regarde votre vidéo pour faire tomber chaque mot pile avec son ingrédient…"
            : sync === "ok" ? "✓ Mots calés sur la vidéo : chaque mot s'affiche quand son ingrédient tombe."
            : "Les mots n'ont pas pu être calés cette fois : ils s'affichent à intervalles réguliers. Rouvrez l'éditeur pour réessayer."}
        </p>
      )}
    </div>
  );
}

/** Une vidéo par scène : la caisse s'ouvre, puis le vin est versé… chaque vidéo avance au défilement. */
function SceneClips({ id, content, busy, onContent }: P) {
  const urls = content.photos.filter((u) => /^https?:\/\//.test(u));
  const chapters = content.highlights.filter((h) => h.title.trim()).length || 1;
  const room = Math.max(0, Math.min(3, urls.length - 1, chapters));
  const clips = content.cinema?.clips ?? [];
  const [sending, setSending] = useState(0);
  const [msg, setMsg] = useState("");
  if (!room) return null;

  async function send(slot: number, file: File | undefined) {
    if (!file) return;
    setSending(slot);
    setMsg("Envoi de la vidéo…");
    try {
      const src = await uploadVideo(file, "intro");
      const res = await fetch(`/api/sites/${id}/video-intro`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ src, slot }) });
      const data = (await res.json().catch(() => null)) as { content?: SiteContent; error?: string } | null;
      if (!res.ok || !data?.content) throw new Error(data?.error || "La vidéo n'a pas pu être enregistrée.");
      onContent?.(data.content);
      setMsg(`Vidéo de la scène ${slot + 1} en place ✓ Faites défiler l'aperçu.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "La vidéo n'a pas pu être envoyée.");
    } finally {
      setSending(0);
    }
  }
  async function remove(slot: number) {
    setSending(slot);
    const res = await fetch(`/api/sites/${id}/video-intro?slot=${slot}`, { method: "DELETE" }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { content?: SiteContent } | null;
    if (data?.content) onContent?.(data.content);
    setMsg(data?.content ? "Vidéo retirée : la photo revient." : "Réessayez.");
    setSending(0);
  }

  return (
    <div className="mt-3 rounded-2xl border border-line p-3">
      <p className="text-sm font-medium">🎞️ Une vidéo à chaque scène (gratuit)</p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted">Remplacez une photo par une vidéo : elle avance quand le visiteur descend, et recule s&apos;il remonte. Ex. : la caisse s&apos;ouvre, puis le vin est versé, puis la planche arrive.</p>
      <div className="mt-2 space-y-2">
        {Array.from({ length: room }, (_, k) => {
          const slot = k + 1;
          const has = Boolean(clips[k]);
          return (
            <div key={slot} className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls[slot]} alt="" className="h-12 w-9 shrink-0 rounded-md object-cover" />
              <span className="flex-1 text-xs">Scène {slot + 1}{has ? " · vidéo ✓" : " · photo"}</span>
              {has && (
                <button type="button" disabled={busy || sending > 0} onClick={() => remove(slot)} className="rounded-full border border-line px-3 py-1.5 text-xs disabled:opacity-40">Retirer</button>
              )}
              <label className={`cursor-pointer rounded-full border border-line px-3 py-1.5 text-xs font-medium ${busy || sending > 0 ? "pointer-events-none opacity-40" : ""}`}>
                {sending === slot ? "Envoi…" : has ? "Changer" : "📁 Vidéo"}
                <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden"
                  onChange={(e) => { send(slot, e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
          );
        })}
      </div>
      {msg && <p className="mt-2 text-xs text-muted">{msg}</p>}
    </div>
  );
}

function CinemaCard(p: P) {
  const { content, busy, save } = p;
  const c = content.cinema ?? { enabled: false, look: "elegance" as const, transition: "auto" as const, speed: "normale" as const, giant: "auto" as const, giantText: "", intro: "auto" as const };
  const [word, setWord] = useState(c.giantText);
  const photos = content.photos.filter((u) => /^https?:\/\//.test(u)).length;
  const scenes = Math.min(photos, 4) + (photos >= 2 && content.offer.categories.some((cat) => cat.items.length) ? 1 : 0);
  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-xs transition ${on ? "bg-clic text-onclic" : "border border-line text-muted hover:border-clic/60 hover:text-ink"}`;
  const look = CINEMA_LOOKS.find((l) => l.id === c.look) ?? CINEMA_LOOKS[0];
  const tradeVideo = Boolean(pickIntro(c.intro, [content.brand.name, content.brand.tagline, content.hero.eyebrow, content.hero.title, content.offer.title].join(" "), c.aiIntro)?.trade);
  const put = (patch: Partial<typeof c>, ok: string) => save({ cinema: { ...c, ...patch } }, ok);
  const label = "mt-3 text-[11px] font-medium uppercase tracking-wider text-muted";
  return (
    <Card hot={c.enabled} title="Mode cinéma"
      text="Le haut de votre site devient un petit film : vos photos passent en plein écran l'une après l'autre quand on fait défiler, avec vos phrases par-dessus, puis votre carte. Effet « grande agence », sans rien à faire."
      right={<Toggle on={c.enabled} label="Mode cinéma" disabled={busy}
        onClick={() => put({ enabled: !c.enabled }, c.enabled ? "Mode cinéma retiré." : "Mode cinéma activé ✓ Faites défiler l'aperçu pour le voir.")} />}>
      {c.enabled && (
        <>
          <EffectsAtelier c={c} busy={busy} hasVideo={Boolean(c.aiIntro?.status === "ready" && c.aiIntro.src)} put={put} />
          {c.film === "gouts" && <FlavorEditor content={content} busy={busy} c={c} put={put} />}
          <p className={label}>Style</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CINEMA_LOOKS.map((l) => (
              <button key={l.id} type="button" disabled={busy} className={chip(c.look === l.id)}
                onClick={() => put({ look: l.id }, `Style ${l.label.slice(2)} choisi ✓`)}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">{look.hint}</p>
          <p className={label}>Passage d&apos;une photo à l&apos;autre</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CINEMA_TRANSITION_LABELS.map(([id, txt]) => (
              <button key={id} type="button" disabled={busy} className={chip(c.transition === id)} onClick={() => put({ transition: id }, "Passage changé ✓")}>{txt}</button>
            ))}
          </div>
          <AiVideoBox {...p} />
          {c.aiIntro?.status === "ready" && c.aiIntro.src && (
            <>
              <p className={label}>Le film</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {([["video", "🎬 Vidéo seule", "Votre vidéo en grand. Les photos restent dans la galerie."], ["photos", "🖼 Vidéo + photos", "La vidéo, puis vos photos en plein écran l'une après l'autre."]] as const).map(([k, t, d]) => {
                  const on = (c.film ?? "video") === k;
                  return (
                    <button key={k} type="button" disabled={busy} aria-pressed={on}
                      onClick={() => put({ film: k }, k === "video" ? "Film « vidéo seule » ✓ Regardez l'aperçu : la vidéo avance toute seule." : "Film « vidéo + photos » ✓")}
                      className={`rounded-xl border px-3 py-2 text-left transition ${on ? "border-clic bg-clic/10" : "border-line"}`}>
                      <span className="block text-xs font-medium">{t}</span>
                      <span className="block text-[10px] leading-snug text-muted">{d}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {c.aiIntro?.status === "ready" && c.aiIntro.src && (c.film ?? "video") === "video" && (
            <>
              <p className={label}>Comment elle avance</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {([["auto", "📱🖱 Automatique", "Présentation sur téléphone, défilement étape par étape sur ordinateur. Conseillé."], ["play", "▶ Présentation", "Elle se joue toute seule, comme une vidéo. Rien à faire."], ["scroll", "↕ Défilement", "Chaque geste vers le bas joue l'étape suivante, en rythme."], ["both", "✨ Les deux", "On peut défiler ; sans rien toucher, elle se joue toute seule."]] as const).map(([k, t, d]) => {
                  const on = (c.play ?? "auto") === k;
                  return (
                    <button key={k} type="button" disabled={busy} aria-pressed={on}
                      onClick={() => put({ play: k }, k === "auto" ? "Présentation sur téléphone, défilement sur ordinateur ✓" : k === "play" ? "La vidéo se joue toute seule ✓" : k === "scroll" ? "La vidéo avance au défilement, en rythme ✓" : "Défilement + lecture toute seule ✓")}
                      className={`rounded-xl border px-3 py-2 text-left transition ${on ? "border-clic bg-clic/10" : "border-line"}`}>
                      <span className="block text-xs font-medium">{t}</span>
                      <span className="block text-[10px] leading-snug text-muted">{d}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {(c.film === "photos" || !(c.aiIntro?.status === "ready" && c.aiIntro.src)) && <SceneClips {...p} />}
          {CINEMA_INTROS.some((i) => i.ready) && (
            <>
              <p className={label}>Vidéo d&apos;ouverture</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <button type="button" disabled={busy} className={chip((c.intro ?? "auto") === "auto")} onClick={() => put({ intro: "auto" }, "Vidéo choisie selon votre métier ✓")}>Selon mon métier</button>
                {CINEMA_INTROS.filter((i) => i.ready).map((i) => (
                  <button key={i.id} type="button" disabled={busy} className={chip(c.intro === i.id)} onClick={() => put({ intro: i.id as typeof c.intro }, "Vidéo d'ouverture changée ✓")}>{i.label}</button>
                ))}
                <button type="button" disabled={busy} className={chip(c.intro === "aucune")} onClick={() => put({ intro: "aucune" }, "Vidéo d'ouverture retirée.")}>Aucune</button>
              </div>
            </>
          )}
          <p className={label}>Vitesse du film</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {CINEMA_SPEED_LABELS.map(([id, txt]) => (
              <button key={id} type="button" disabled={busy} className={chip(c.speed === id)} onClick={() => put({ speed: id }, `Vitesse ${txt.toLowerCase()} ✓`)}>{txt}</button>
            ))}
          </div>
          <p className={label}>Grand mot en fond</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button type="button" disabled={busy} className={chip(c.giant === "auto")} onClick={() => put({ giant: "auto" }, "Grand mot automatique ✓")}>Automatique</button>
            <button type="button" disabled={busy} className={chip(c.giant === "perso")} onClick={() => put({ giant: word.trim() ? "perso" : "auto", giantText: word.trim() }, word.trim() ? "Votre mot est en place ✓" : "Écrivez d'abord votre mot.")}>Mon mot</button>
            <button type="button" disabled={busy} className={chip(c.giant === "aucun")} onClick={() => put({ giant: "aucun" }, "Grand mot retiré.")}>Aucun</button>
          </div>
          {c.giant !== "aucun" && (
            <div className="mt-2 flex gap-2">
              <input value={word} maxLength={20} onChange={(e) => setWord(e.target.value)} placeholder="Ex. BURGER, SAVEURS, BANDOL" className={input} />
              <button type="button" disabled={busy || !word.trim() || word.trim() === c.giantText} onClick={() => put({ giant: "perso", giantText: word.trim() }, "Votre mot est en place ✓")}
                className="shrink-0 rounded-full bg-clic px-4 text-sm font-medium text-onclic disabled:opacity-40">OK</button>
            </div>
          )}
          <p className={`mt-3 text-xs ${photos < 2 && !tradeVideo ? "text-clic" : "text-muted"}`}>
            {tradeVideo
              ? "La vidéo de votre métier est en haut de votre site (vidéo d'illustration, la même pour plusieurs commerces). Pour montrer vos vrais produits, faites votre propre vidéo juste au-dessus."
              : photos < 2
              ? "Ajoutez au moins 2 photos (4 ou 5, c'est encore mieux) : le film se met en route tout seul."
              : `Votre film : ${scenes} scènes avec vos ${photos} photos.${photos < 4 ? " Ajoutez des photos pour un film plus long." : ""} Les plus belles photos en premier !`}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">💬 Vous pouvez aussi le dire à l&apos;IA : « passage en portes », « plus lent », « mets le mot BURGER en géant ».</p>
        </>
      )}
    </Card>
  );
}

/* ---------- Mode cinéma : atelier des effets (comme l'atelier des reliefs) ---------- */

type CineSettings = NonNullable<SiteContent["cinema"]>;
type Put = (patch: Partial<CineSettings>, ok: string) => void;

/** 12 effets tout prêts : un appui règle le style, le passage, la vitesse et le type de film. */
const CINE_EFFECTS: { id: string; name: string; hint: string; patch: Partial<CineSettings>; video?: boolean }[] = [
  { id: "gouts", name: "Défilé des saveurs", hint: "Un produit à la fois en grand, son nom géant derrière, la couleur change. Idéal burgers, pizzas, gâteaux.", patch: { film: "gouts" } },
  { id: "video", name: "Vidéo seule", hint: "Votre vidéo d'ouverture en grand, les ingrédients apparaissent un par un.", patch: { film: "video" }, video: true },
  { id: "loupe", name: "Loupe élégante", hint: "Chaque photo s'ouvre en rond, comme une loupe.", patch: { film: "photos", look: "elegance", transition: "rond", speed: "normale" } },
  { id: "rideau", name: "Rideau de lumière", hint: "Un trait de lumière balaie l'écran entre les photos.", patch: { film: "photos", look: "energie", transition: "rideau", speed: "normale" } },
  { id: "portes", name: "Portes qui s'ouvrent", hint: "La photo s'ouvre en deux comme une porte.", patch: { film: "photos", look: "elegance", transition: "portes", speed: "normale" } },
  { id: "plongee", name: "Plongée", hint: "On plonge dans la photo suivante. Rapide et moderne.", patch: { film: "photos", look: "energie", transition: "zoom", speed: "rapide" } },
  { id: "fondu", name: "Fondu tout doux", hint: "Les photos se fondent lentement. Calme et chic.", patch: { film: "photos", look: "elegance", transition: "fondu", speed: "lente" } },
  { id: "carte", name: "Carte qui grandit", hint: "Une petite carte photo grandit jusqu'à remplir l'écran.", patch: { film: "photos", look: "magazine", transition: "carte", speed: "normale" } },
  { id: "decoupe", name: "Découpage", hint: "La photo se découpe en bandes qui glissent.", patch: { film: "photos", look: "energie", transition: "decoupage", speed: "normale" } },
  { id: "magazine", name: "Magazine", hint: "Page claire, photo glissée entre les lettres de votre nom.", patch: { film: "photos", look: "magazine", transition: "auto", speed: "normale" } },
  { id: "grand", name: "Grand écran", hint: "Grandes photos lentes, textes fins. Effet salle de cinéma.", patch: { film: "photos", look: "elegance", transition: "auto", speed: "lente" } },
  { id: "energie", name: "Énergie pure", hint: "Capitales, repères d'écran, tout va vite.", patch: { film: "photos", look: "energie", transition: "auto", speed: "rapide" } },
];

function EffectsAtelier({ c, busy, hasVideo, put }: { c: CineSettings; busy: boolean; hasVideo: boolean; put: Put }) {
  const film = c.film ?? (hasVideo ? "video" : "photos");
  const now = { ...c, film } as Record<string, unknown>;
  const active = CINE_EFFECTS.find((e) => Object.entries(e.patch).every(([k, v]) => now[k] === v));
  return (
    <div className="mt-3">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Atelier des effets</p>
      <p className="mt-0.5 text-[11px] text-muted">Touchez un effet : l&apos;aperçu change tout de suite.</p>
      <style>{FX_CSS}</style>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {CINE_EFFECTS.map((e) => {
          const on = active?.id === e.id;
          const off = e.video && !hasVideo;
          return (
            <button key={e.id} type="button" disabled={busy} aria-pressed={on} title={e.hint}
              onClick={() => put(e.patch, off ? `Effet « ${e.name} » choisi : créez votre vidéo juste en dessous pour le voir.` : `Effet « ${e.name} » ✓ Regardez l'aperçu.`)}
              className={`overflow-hidden rounded-xl border text-left transition ${on ? "border-clic ring-2 ring-clic/40" : "border-line hover:border-clic/60"}`}>
              <span className={`fx fx-${e.id}`} aria-hidden><i /><b /></span>
              <span className="block px-2 pb-1.5 pt-1 text-[11px] font-medium leading-tight">{e.name}</span>
            </button>
          );
        })}
      </div>
      {active && <p className="mt-2 text-[11px] leading-relaxed text-muted">{active.hint}</p>}
    </div>
  );
}

/** Petites vignettes animées des effets (aucune image : de simples formes). */
const FX_CSS = `
.fx{position:relative;display:block;aspect-ratio:16/11;overflow:hidden;background:linear-gradient(135deg,#3a1d10,#b5571c)}
.fx i,.fx b{position:absolute;display:block}
.fx-gouts{animation:fx-bg 4.8s infinite steps(1)}
@keyframes fx-bg{0%{background:#f2b632}33%{background:#d7263d}66%{background:#2f9e44}}
.fx-gouts i{left:50%;top:58%;width:46%;aspect-ratio:1;border-radius:50%;translate:-50% -50%;background:radial-gradient(circle at 40% 35%,#ffd9a0,#c2561d 60%,#6b2a10);animation:fx-spin 1.6s cubic-bezier(.2,.8,.2,1) infinite;box-shadow:0 8px 16px rgba(0,0,0,.35)}
@keyframes fx-spin{0%{transform:translateY(60%) rotate(-140deg) scale(.6);opacity:0}30%,85%{transform:none;opacity:1}100%{transform:translateY(-50%) rotate(90deg);opacity:0}}
.fx-gouts b{left:0;right:0;top:14%;height:22%;background:repeating-linear-gradient(90deg,rgba(255,255,255,.9) 0 9%,transparent 9% 12%);opacity:.85}
.fx-video{background:#0b0b0b}
.fx-video i{left:38%;right:38%;top:10%;bottom:10%;border-radius:5px;background:linear-gradient(180deg,#e0a040,#8a3a10);box-shadow:0 0 18px rgba(255,140,40,.6)}
.fx-video b{left:6%;top:44%;width:24%;height:10%;background:#fff;border-radius:2px;animation:fx-word 1.8s infinite}
@keyframes fx-word{0%{opacity:0;transform:translateY(6px)}25%,70%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-6px)}}
.fx-loupe i{inset:0;background:linear-gradient(135deg,#f7d9a8,#e07a2e);clip-path:circle(0% at 50% 50%);animation:fx-circle 2.4s infinite}
@keyframes fx-circle{0%{clip-path:circle(0% at 50% 50%)}60%,100%{clip-path:circle(75% at 50% 50%)}}
.fx-rideau i{top:0;bottom:0;width:18%;background:linear-gradient(90deg,transparent,#fff,transparent);animation:fx-sweep 1.8s infinite}
@keyframes fx-sweep{from{left:-20%}to{left:110%}}
.fx-portes i,.fx-portes b{top:0;bottom:0;width:50%;background:linear-gradient(135deg,#2b1408,#6b3420);animation:fx-doorl 2.4s infinite}
.fx-portes i{left:0}.fx-portes b{right:0;animation-name:fx-doorr}
@keyframes fx-doorl{0%,20%{transform:none}70%,100%{transform:translateX(-100%)}}
@keyframes fx-doorr{0%,20%{transform:none}70%,100%{transform:translateX(100%)}}
.fx-plongee i{left:50%;top:50%;width:30%;aspect-ratio:16/11;translate:-50% -50%;background:linear-gradient(135deg,#ffd48a,#d7263d);animation:fx-zoom 1.6s infinite ease-in}
@keyframes fx-zoom{from{transform:scale(.3);opacity:.4}to{transform:scale(4);opacity:1}}
.fx-fondu i{inset:0;background:linear-gradient(135deg,#e9d5c0,#9c6b4a);animation:fx-fade 3s infinite}
@keyframes fx-fade{0%,100%{opacity:0}50%{opacity:1}}
.fx-carte{background:#f3ede4}
.fx-carte i{left:50%;top:50%;width:22%;aspect-ratio:3/4;translate:-50% -50%;border-radius:3px;background:linear-gradient(135deg,#e0a040,#8a3a10);animation:fx-grow 2.4s infinite}
@keyframes fx-grow{0%,25%{width:22%;border-radius:3px}75%,100%{width:110%;border-radius:0}}
.fx-decoupe i{inset:0;background:repeating-linear-gradient(90deg,#f2b632 0 20%,#d7263d 20% 40%);animation:fx-strips 1.8s infinite}
@keyframes fx-strips{0%{clip-path:inset(0 0 100% 0)}60%,100%{clip-path:inset(0 0 0 0)}}
.fx-magazine{background:#f6f1e8}
.fx-magazine i{left:10%;right:10%;top:30%;height:30%;background:linear-gradient(90deg,#1b1b1b 0 15%,transparent 15% 20%,#1b1b1b 20% 35%,transparent 35% 40%,#1b1b1b 40% 55%,transparent 55% 60%,#1b1b1b 60% 75%,transparent 75% 80%,#1b1b1b 80%)}
.fx-magazine b{left:42%;top:22%;width:16%;height:46%;background:linear-gradient(135deg,#e0a040,#8a3a10);animation:fx-slide 2.4s infinite}
@keyframes fx-slide{0%{transform:translateY(40%);opacity:0}40%,100%{transform:none;opacity:1}}
.fx-grand{background:#050505}
.fx-grand i{left:0;right:0;top:16%;bottom:16%;background:linear-gradient(135deg,#7a4a2a,#e3b27a);animation:fx-ken 4s infinite alternate}
@keyframes fx-ken{from{transform:scale(1)}to{transform:scale(1.15)}}
.fx-energie{background:#111}
.fx-energie i{inset:12%;border:2px solid #ff5b1f;border-radius:2px;animation:fx-blink .5s infinite alternate}
.fx-energie b{left:20%;top:40%;width:60%;height:18%;background:#fff;animation:fx-shake .35s infinite alternate}
@keyframes fx-blink{to{opacity:.35}}
@keyframes fx-shake{to{transform:translateX(4px)}}
@media (prefers-reduced-motion:reduce){.fx,.fx i,.fx b{animation:none!important}}
`;

/** Les produits du « Défilé des saveurs » : nom, photo, petite phrase, prix, couleur de fond. */
function FlavorEditor({ content, busy, c, put }: { content: SiteContent; busy: boolean; c: CineSettings; put: Put }) {
  const photos = content.photos.filter((u) => /^https?:\/\//.test(u));
  const fromMenu = () => content.offer.categories.flatMap((cat) => cat.items).filter((it) => it.name.trim()).slice(0, Math.min(6, photos.length))
    .map((it, k) => ({ name: it.name.slice(0, 40), text: it.description.slice(0, 200), price: it.price.slice(0, 20), photo: photos[k], color: FLAVOR_COLORS[k % FLAVOR_COLORS.length] }));
  const [list, setList] = useState(() => (c.flavors?.length ? c.flavors : fromMenu()));
  const set = (k: number, patch: Partial<(typeof list)[number]>) => setList((l) => l.map((f, j) => (j === k ? { ...f, ...patch } : f)));
  const nextPhoto = (cur: string) => photos[(photos.indexOf(cur) + 1) % photos.length] ?? cur;
  const field = "w-full rounded-lg border border-line bg-cream px-2 py-1.5 text-xs outline-none focus:border-ink/60";
  if (photos.length < 2) return <p className="mt-3 text-xs text-clic">Ajoutez au moins 2 photos de vos produits (une par goût) pour le Défilé des saveurs.</p>;
  return (
    <div className="mt-3 rounded-2xl border border-line p-3">
      <p className="text-sm font-medium">🍔 Vos produits du défilé</p>
      <p className="mt-0.5 text-[11px] leading-snug text-muted">Un produit par goût (8 maximum). Touchez la photo pour en changer. Des photos vues de dessus, bien nettes, rendent le mieux.</p>
      <div className="mt-2 space-y-2.5">
        {list.map((f, k) => (
          <div key={k} className="flex gap-2">
            <button type="button" onClick={() => set(k, { photo: nextPhoto(f.photo) })} aria-label="Changer la photo" className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-4" style={{ borderColor: f.color || FLAVOR_COLORS[k % 8] }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.photo} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-black/55 text-[9px] text-white">changer</span>
            </button>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex gap-1">
                <input value={f.name} maxLength={40} onChange={(e) => set(k, { name: e.target.value })} placeholder="Nom (ex. Smoky)" className={field} />
                <input value={f.price} maxLength={20} onChange={(e) => set(k, { price: e.target.value })} placeholder="Prix" className={`${field} !w-20 shrink-0`} />
              </div>
              <input value={f.text} maxLength={200} onChange={(e) => set(k, { text: e.target.value })} placeholder="Petite phrase (ex. cheddar fumé, oignons confits)" className={field} />
              <div className="flex items-center gap-1">
                {FLAVOR_COLORS.map((col) => (
                  <button key={col} type="button" aria-label={`Couleur ${col}`} onClick={() => set(k, { color: col })}
                    className={`h-4 w-4 rounded-full ${f.color === col ? "ring-2 ring-ink ring-offset-1" : ""}`} style={{ background: col }} />
                ))}
                <button type="button" onClick={() => setList((l) => l.filter((_, j) => j !== k))} className="ml-auto text-[11px] text-muted underline">Retirer</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {list.length < 8 && (
          <button type="button" onClick={() => setList((l) => [...l, { name: "", text: "", price: "", photo: photos[l.length % photos.length], color: FLAVOR_COLORS[l.length % FLAVOR_COLORS.length] }])}
            className="rounded-full border border-line px-3 py-1.5 text-xs">+ Ajouter un produit</button>
        )}
        <button type="button" onClick={() => setList(fromMenu())} className="rounded-full border border-line px-3 py-1.5 text-xs">↺ Reprendre ma carte</button>
        <button type="button" disabled={busy || list.filter((f) => f.name.trim()).length < 2}
          onClick={() => put({ flavors: list.filter((f) => f.name.trim()).map((f) => ({ ...f, name: f.name.trim(), text: f.text.trim(), price: f.price.trim() })) }, "Défilé des saveurs enregistré ✓ Regardez l'aperçu.")}
          className="rounded-full bg-clic px-4 py-1.5 text-xs font-medium text-onclic disabled:opacity-40">Enregistrer le défilé</button>
      </div>
    </div>
  );
}

/* ---------- Décor de fêtes ---------- */

const FESTIVE_EMOJI: Record<string, string> = { noel: "🎄", "nouvel-an": "🥂", "saint-valentin": "❤️", paques: "🥚", "fete-des-meres": "💐", "14-juillet": "🎆", halloween: "🎃" };

const FESTIVE_PLACES: [FestiveZone, string, string][] = [
  ["fond", "Le fond du site", "Derrière toutes les parties"],
  ["haut", "La photo du haut", "La première chose qu'on voit"],
  ["photo2", "La 2e photo", "Celle de « La maison »"],
  ["galerie", "Les autres photos", "La galerie de photos"],
];

function FestiveCard({ content, busy, save }: P) {
  const mode: FestiveMode = content.festive ?? "off";
  const zones: FestiveZone[] = content.festiveZones?.length ? content.festiveZones : DEFAULT_ZONES;
  const today = parisDay();
  const now = festiveOn(today);
  const next = nextFestive(today);
  const status = mode === "off"
    ? "Aucun décor pour l'instant."
    : mode === "auto"
      ? now ? `En ce moment : décor ${FESTIVE_INFO[now].label}.` : next ? `Prochain décor : ${FESTIVE_INFO[next.festive].label}, à partir du ${dateLong(next.date)}.` : ""
      : `Décor ${FESTIVE_INFO[mode].label} affiché tous les jours, jusqu'à ce que vous le changiez.`;
  const pick = (m: FestiveMode, ok: string) => save({ festive: m }, ok);
  const chip = (on: boolean) => `rounded-full px-3 py-1.5 text-xs transition ${on ? "bg-clic text-onclic" : "border border-line text-muted hover:border-clic/60 hover:text-ink"}`;
  return (
    <Card hot={mode !== "off"} title="Décor de fêtes"
      text="Votre site se met aux couleurs des fêtes : neige et traîneau du Père Noël, citrouilles d'Halloween, œufs de Pâques, cœurs de la Saint-Valentin… Discret, il ne cache jamais vos textes."
      right={<Toggle on={mode !== "off"} label="Décor de fêtes" disabled={busy}
        onClick={() => pick(mode === "off" ? "auto" : "off", mode === "off" ? "Décor de fêtes activé ✓" : "Décor de fêtes retiré.")} />}>
      {mode !== "off" && (
        <>
          <p className="mt-3 text-xs text-muted">{status}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" disabled={busy} onClick={() => pick("auto", "Décor automatique : il change tout seul selon la fête ✓")} className={chip(mode === "auto")}>
              ✨ Automatique (conseillé)
            </button>
            {FESTIVE.map((f) => (
              <button key={f} type="button" disabled={busy} onClick={() => pick(f, `Décor ${FESTIVE_INFO[f].label} en ligne ✓`)} className={chip(mode === f)}>
                {FESTIVE_EMOJI[f]} {FESTIVE_INFO[f].label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Où mettre le décor ? Touchez pour ajouter ou enlever.</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {FESTIVE_PLACES.map(([z, label, sub]) => {
              const on = zones.includes(z);
              const next = on ? zones.filter((x) => x !== z) : [...zones, z];
              return (
                <button key={z} type="button" disabled={busy || (on && zones.length === 1)} aria-pressed={on}
                  onClick={() => save({ festiveZones: next }, on ? `Décor retiré : ${label.toLowerCase()} ✓` : `Décor ajouté : ${label.toLowerCase()} ✓`)}
                  className={`rounded-xl px-3 py-2 text-left transition ${on ? "bg-clic text-onclic" : "border border-line text-muted hover:border-clic/60 hover:text-ink"}`}>
                  <span className="block text-xs font-medium">{on ? "✓ " : "+ "}{label}</span>
                  <span className={`block text-[11px] ${on ? "text-ink/85" : "text-muted"}`}>{sub}</span>
                </button>
              );
            })}
          </div>
          {mode === "auto" && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Automatique : {FESTIVE.map((f) => `${FESTIVE_INFO[f].label} ${FESTIVE_INFO[f].when}`).join(" · ")}. Le reste de l&apos;année, aucun décor.
            </p>
          )}
        </>
      )}
    </Card>
  );
}

/* ---------- Complet ce soir → liste d'attente ---------- */

function WaitlistCard({ content, busy, save }: P) {
  const booking = content.booking?.enabled;
  if (!booking) return null;
  const full = content.waitlist?.fullDay === parisDay();
  return (
    <Card hot={full} title="Complet ce soir"
      text="Activez-le quand vous êtes complet : les clients s'inscrivent sur une liste d'attente au lieu de réserver. Si une table se libère, prévenez-les par SMS en un geste depuis « Réservations »."
      right={<Toggle on={full} label="Complet ce soir" disabled={busy}
        onClick={() => save({ waitlist: { fullDay: full ? "" : parisDay() } }, full ? "Réservations rouvertes ✓" : "Liste d'attente activée pour ce soir ✓")} />} />
  );
}

/* ---------- Prise de rendez-vous ---------- */

const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

/** Jamais de prestations ni de prix inventés : on part de la carte du site, ou d'une ligne vide. */
function servicesFromOffer(content: SiteContent) {
  const items = content.offer.categories.flatMap((c) => c.items).filter((i) => i.name.trim() && i.price.trim() && i.price.trim().length <= 20).slice(0, 12);
  return items.length ? items.map((i) => ({ name: i.name.trim().slice(0, 60), minutes: 30, price: i.price.trim() })) : [{ name: "", minutes: 30, price: "" }];
}

function AppointmentsCard({ content, busy, save }: P) {
  const a = content.appointments ?? { enabled: false, staff: [], services: [], days: [2, 3, 4, 5, 6], open: "09:00", close: "19:00" };
  const [staff, setStaff] = useState(a.staff.join(", "));
  const [services, setServices] = useState(a.services.length ? a.services : servicesFromOffer(content));
  // Allumé sans aucune prestation : on montre le formulaire, rien n'est publié avant « Enregistrer ».
  const [filling, setFilling] = useState(false);
  const [days, setDays] = useState(a.days);
  const [open, setOpen] = useState(a.open);
  const [close, setClose] = useState(a.close);
  const body = (enabled: boolean) => ({
    appointments: {
      enabled, days, open, close,
      staff: staff.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 10),
      services: services.filter((s) => s.name.trim()).map((s) => ({ name: s.name.trim(), minutes: s.minutes, price: s.price.trim() })),
    },
  });
  return (
    <Card title="Prise de rendez-vous" text="Pour les coiffeurs, instituts, barbiers… Vos clients choisissent la prestation, la personne et un créneau libre. Les rendez-vous arrivent dans « Réservations »."
      right={<Toggle on={a.enabled || filling} label="Prise de rendez-vous" disabled={busy}
        onClick={() => {
          if (!a.enabled) return setFilling(!filling);
          setFilling(false);
          void save(body(false), "Prise de rendez-vous retirée.");
        }} />}>
      {(a.enabled || filling) && (
        <div className="mt-3 space-y-3">
          <div>
            {!a.enabled && <p className="mb-3 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">Pas encore sur votre site. Vérifiez vos prestations, les durées et les prix, puis touchez « Mettre en ligne ».</p>}
            <p className="text-xs text-muted">Prestations (nom, durée, prix)</p>
            {services.map((s, k) => (
              <div key={k} className="mt-1.5 flex gap-1.5">
                <input value={s.name} onChange={(e) => setServices(services.map((x, j) => (j === k ? { ...x, name: e.target.value } : x)))} maxLength={60} placeholder="Prestation" className={`${input} min-w-0 flex-1`} />
                <select value={s.minutes} onChange={(e) => setServices(services.map((x, j) => (j === k ? { ...x, minutes: Number(e.target.value) } : x)))} className="rounded-xl border border-line bg-cream px-2 text-sm" aria-label="Durée">
                  {[15, 20, 30, 45, 60, 75, 90, 120, 150, 180].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? m % 60 : ""}`}</option>)}
                </select>
                <input value={s.price} onChange={(e) => setServices(services.map((x, j) => (j === k ? { ...x, price: e.target.value } : x)))} maxLength={20} placeholder="Prix" className={`${input} !w-20 shrink-0`} />
                <button type="button" aria-label="Retirer" onClick={() => setServices(services.filter((_, j) => j !== k))} className="px-1 text-muted">✕</button>
              </div>
            ))}
            {services.length < 30 && <button type="button" onClick={() => setServices([...services, { name: "", minutes: 30, price: "" }])} className="mt-2 text-sm text-clic">+ Ajouter une prestation</button>}
          </div>
          <label className="block text-xs text-muted">L&apos;équipe (prénoms séparés par des virgules, facultatif)
            <input value={staff} onChange={(e) => setStaff(e.target.value)} placeholder="Léa, Max" className={`${input} mt-1`} />
          </label>
          <div>
            <p className="text-xs text-muted">Jours d&apos;ouverture</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <button key={d} type="button" onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}
                  className={`rounded-full border px-3 py-1.5 text-sm ${days.includes(d) ? "border-clic bg-clic/15" : "border-line text-muted"}`}>{DAYS[d]}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted">
            De <input type="time" value={open} step={900} onChange={(e) => setOpen(e.target.value)} className="rounded-xl border border-line bg-cream px-2 py-2 text-ink" />
            à <input type="time" value={close} step={900} onChange={(e) => setClose(e.target.value)} className="rounded-xl border border-line bg-cream px-2 py-2 text-ink" />
          </div>
          <button type="button" disabled={busy || !services.some((s) => s.name.trim()) || !days.length || !(close > open)} onClick={() => save(body(true), a.enabled ? "Rendez-vous enregistrés ✓" : "Prise de rendez-vous en ligne ✓")} className={primary}>{a.enabled ? "Enregistrer" : "Mettre en ligne"}</button>
          {!(close > open) && <p className="text-xs text-red-400" role="alert">L&apos;heure de fin doit être après l&apos;heure de début, sinon aucun créneau n&apos;est proposé.</p>}
        </div>
      )}
    </Card>
  );
}

/* ---------- Carte de fidélité ---------- */

function LoyaltyCardOwner({ id, content, busy, save }: P) {
  const l = content.loyalty ?? { enabled: false, goal: 10, reward: "Un café offert" };
  const [goal, setGoal] = useState(l.goal);
  const [reward, setReward] = useState(l.reward);
  const [code, setCode] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!l.enabled) return;
    fetch(`/api/sites/${id}/fidelite`).then((r) => r.json()).then((d) => setCode(d.ready ? d.code : null)).catch(() => setCode(null));
  }, [id, l.enabled]);
  return (
    <Card title="Carte de fidélité" text="Fini les cartes en carton : vos clients gardent leur carte sur leur téléphone. À chaque visite, vous leur donnez le code du jour, ils ont leur tampon. Impossible de tricher."
      right={<Toggle on={l.enabled} label="Carte de fidélité" disabled={busy}
        onClick={() => save({ loyalty: { enabled: !l.enabled, goal, reward } }, l.enabled ? "Carte de fidélité retirée." : "Carte de fidélité en ligne ✓")} />}>
      {l.enabled && (
        <div className="mt-3 space-y-3">
          <div className="rounded-2xl bg-cream p-4 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-muted">Code du jour</p>
            <p className="mt-1 font-mono text-4xl font-semibold tracking-[0.3em] text-clic">{code === undefined ? "…" : code ?? "----"}</p>
            <p className="mt-1 text-xs text-muted">{code === null ? "Les codes ne sont pas encore prêts. Réessayez plus tard." : "À donner au client en caisse. Il change chaque jour."}</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted">Récompense à la</span>
            <select value={goal} onChange={(e) => setGoal(Number(e.target.value))} className="rounded-xl border border-line bg-cream px-2 py-2" aria-label="Nombre de visites">
              {[5, 6, 8, 10, 12, 15].map((n) => <option key={n} value={n}>{n}e</option>)}
            </select>
            <span className="text-muted">visite :</span>
          </div>
          <input value={reward} onChange={(e) => setReward(e.target.value)} maxLength={80} placeholder="Un café offert" className={input} />
          <button type="button" disabled={busy || !reward.trim() || (goal === l.goal && reward === l.reward)} onClick={() => save({ loyalty: { enabled: true, goal, reward: reward.trim() } }, "Carte de fidélité enregistrée ✓")} className={primary}>Enregistrer</button>
        </div>
      )}
    </Card>
  );
}

/* ---------- Mini-boutique ---------- */

type Product = { name: string; price: string; description: string; photo: string };

function ShopCard({ id, content, busy, save }: P) {
  const sh = content.shop ?? { enabled: false, delivery: false, deliveryNote: "", products: [] };
  const [products, setProducts] = useState<Product[]>(sh.products);
  const [delivery, setDelivery] = useState(sh.delivery);
  const [note, setNote] = useState(sh.deliveryNote);
  const [up, setUp] = useState(-1);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const target = useRef(-1);
  const body = (enabled: boolean) => ({ shop: { enabled, delivery, deliveryNote: note.trim(), products: products.filter((x) => x.name.trim() && x.price.trim()) } });
  const set = (k: number, patch: Partial<Product>) => setProducts((l) => l.map((x, j) => (j === k ? { ...x, ...patch } : x)));
  // Un produit sans nom ou sans prix ne peut pas être vendu : on le dit, au lieu de l'effacer en silence.
  const incomplete = products.filter((x) => !x.name.trim() !== !x.price.trim() || (!x.name.trim() && (x.photo || x.description.trim())));
  const missing = incomplete[0] && (incomplete[0].name.trim() ? `Ajoutez un prix à « ${incomplete[0].name.trim()} » pour le vendre.` : "Donnez un nom à chaque produit.");

  async function sendPhoto(f: File | undefined) {
    const k = target.current;
    if (!f || k < 0) return;
    setUp(k);
    setErr("");
    try { set(k, { photo: await uploadPhoto(f, id) }); } catch (e) { setErr(friendlyError(e, "Envoi impossible.")); }
    setUp(-1);
  }

  return (
    <Card title="Mini-boutique" text="Vendez vos produits sur votre site (coffrets, pâtisseries, cosmétiques…). Retrait en boutique ou livraison. Paiement à la remise (paiement en ligne possible plus tard, 2 %)."
      right={<Toggle on={sh.enabled} label="Mini-boutique" disabled={busy}
        onClick={() => save(body(!sh.enabled), sh.enabled ? "Boutique retirée." : "Boutique en ligne ✓")} />}>
      {sh.enabled && (
        <div className="mt-3 space-y-2">
          {products.map((x, k) => (
            <div key={k} className="flex gap-2 rounded-xl border border-line p-2">
              <button type="button" onClick={() => { target.current = k; file.current?.click(); }}
                className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-cream text-xl text-muted" aria-label="Photo du produit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.photo ? <img src={x.photo} alt="" className="h-full w-full object-cover" /> : up === k ? "…" : "📷"}
              </button>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex gap-1">
                  <input value={x.name} onChange={(e) => set(k, { name: e.target.value })} maxLength={60} placeholder="Produit" className={`${input} min-w-0 flex-1 py-1.5`} />
                  <input value={x.price} onChange={(e) => set(k, { price: e.target.value })} maxLength={20} placeholder="Prix" className={`${input} !w-20 shrink-0 py-1.5`} />
                </div>
                <input value={x.description} onChange={(e) => set(k, { description: e.target.value })} maxLength={200} placeholder="Petite description (facultatif)" className={`${input} py-1.5 text-sm`} />
              </div>
              <button type="button" aria-label="Retirer" onClick={() => setProducts(products.filter((_, j) => j !== k))} className="self-start px-1 text-muted">✕</button>
            </div>
          ))}
          {products.length < 30 && <button type="button" onClick={() => setProducts([...products, { name: "", price: "", description: "", photo: "" }])} className="text-sm text-clic">+ Ajouter un produit</button>}
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void sendPhoto(e.target.files?.[0]); e.target.value = ""; }} />
          {err && <p className="text-xs text-red-400">{err}</p>}
          <label className="flex items-center justify-between gap-3 pt-2 text-sm">Livraison possible
            <Toggle on={delivery} label="Livraison" onClick={() => setDelivery(!delivery)} />
          </label>
          {delivery && <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Ex. Livraison à Bandol et Sanary, 5 €" className={input} />}
          {missing && <p className="text-xs text-amber-200">{missing}</p>}
          <button type="button" disabled={busy || up >= 0 || Boolean(missing)} onClick={() => save(body(true), "Boutique enregistrée ✓")} className={primary}>Enregistrer la boutique</button>
        </div>
      )}
    </Card>
  );
}

/* ---------- Posts Instagram ---------- */

type Post = { headline: string; kicker: string; caption: string; hashtags: string[]; photo: number; day?: string };

function InstagramCard({ id, content, busy }: P) {
  const [idea, setIdea] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [working, setWorking] = useState(false);
  const [msg, setMsg] = useState("");
  async function go(month = false) {
    setWorking(true);
    setMsg("");
    const res = await fetch(`/api/sites/${id}/instagram`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idea, month }) }).catch(() => null);
    const d = await res?.json().catch(() => ({}));
    if (res?.ok && d?.posts) setPosts(d.posts); else setMsg(d?.error || "L'IA n'a pas pu écrire les posts. Réessayez.");
    setWorking(false);
  }
  return (
    <Card title="Posts Instagram" text="L'IA prépare 3 posts avec vos photos : l'image (format Instagram) et le texte. Vous n'avez plus qu'à enregistrer l'image et coller le texte. Compte comme 1 modification IA.">
      <input value={idea} onChange={(e) => setIdea(e.target.value)} maxLength={300} placeholder="Une idée ? Ex. nouveau dessert, soirée jazz vendredi (facultatif)" className={`${input} mt-3`} />
      <button type="button" disabled={busy || working} onClick={() => go()} className={`${primary} mt-2`}>{working ? "L'IA écrit vos posts…" : posts.length ? "Proposer 3 autres posts" : "Créer 3 posts"}</button>
      <button type="button" disabled={busy || working} onClick={() => go(true)} className="mt-2 w-full rounded-full border border-clic/60 py-2.5 text-sm font-medium text-clic disabled:opacity-40">
        📅 Mon mois complet : 8 posts avec les dates · formule Premium
      </button>
      {msg && <p className="mt-2 text-xs text-red-400">{msg}</p>}
      <div className="mt-3 space-y-4">
        {posts.map((p, k) => (
          <div key={`${k}-${p.headline}`}>
            {p.day && <p className="mb-1 text-xs font-medium uppercase tracking-[0.14em] text-clic">À poster : {p.day}</p>}
            <PostPreview post={p} content={content} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function PostPreview({ post, content }: { post: Post; content: SiteContent }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const caption = `${post.caption}\n\n${post.hashtags.map((h) => `#${h}`).join(" ")}`;

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    const W = 1080, H = 1350;
    const theme = THEMES[content.theme] ?? Object.values(THEMES)[0];
    const col = applyLook(theme.colors, content.look);
    const draw = (img?: HTMLImageElement) => {
      ctx.fillStyle = col.bg;
      ctx.fillRect(0, 0, W, H);
      if (img) {
        const s = Math.max(W / img.width, H / img.height);
        ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
        const g = ctx.createLinearGradient(0, H * 0.35, 0, H);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,.82)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      } else {
        const g = ctx.createRadialGradient(W * 0.8, H * 0.15, 50, W * 0.8, H * 0.15, 900);
        g.addColorStop(0, col.accent);
        g.addColorStop(1, col.bg);
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      const ink = img ? "#ffffff" : col.ink;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = col.accent;
      ctx.font = "600 30px system-ui, sans-serif";
      ctx.letterSpacing = "8px";
      ctx.fillText(post.kicker.toUpperCase(), 84, H - 420);
      ctx.letterSpacing = "0px";
      ctx.fillStyle = ink;
      ctx.font = "italic 400 96px Georgia, 'Times New Roman', serif";
      const words = post.headline.split(" ");
      const lines: string[] = [];
      let line = "";
      for (const w of words) {
        const t = line ? `${line} ${w}` : w;
        if (ctx.measureText(t).width > W - 168 && line) { lines.push(line); line = w; } else line = t;
      }
      lines.push(line);
      lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, 84, H - 330 + i * 108));
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.75;
      ctx.font = "500 32px system-ui, sans-serif";
      ctx.fillText(content.brand.name, 84, H - 70);
      ctx.globalAlpha = 1;
      ctx.fillStyle = col.accent;
      ctx.fillRect(84, H - 120, 64, 4);
    };
    const src = content.photos[post.photo];
    if (!src) { draw(); return; }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => draw(img);
    img.onerror = () => draw();
    img.src = src;
  }, [post, content]);

  function download() {
    const a = document.createElement("a");
    try {
      a.href = canvas.current!.toDataURL("image/jpeg", 0.92);
    } catch {
      return;
    }
    a.download = `${content.brand.name.replace(/\W+/g, "-").toLowerCase()}-instagram.jpg`;
    a.click();
  }

  return (
    <div className="rounded-2xl border border-line p-3">
      <canvas ref={canvas} width={1080} height={1350} className="w-full rounded-xl" />
      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{caption}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={download} className="rounded-full bg-clic py-2.5 text-sm font-medium text-onclic">Enregistrer l&apos;image</button>
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(caption); setCopied(true); setTimeout(() => setCopied(false), 1800); }}
          className="rounded-full border border-line py-2.5 text-sm">{copied ? "Texte copié ✓" : "Copier le texte"}</button>
      </div>
    </div>
  );
}

/* ---------- Fiche Google ---------- */

function GoogleCard({ content }: P) {
  const [copied, setCopied] = useState("");
  const description = (content.seo.description || content.about.paragraphs.join(" ")).slice(0, 750);
  const hours = content.hours.map((h) => `${h.days} : ${h.time}`).join("\n");
  const copy = (k: string, t: string) => { void navigator.clipboard?.writeText(t); setCopied(k); setTimeout(() => setCopied(""), 1800); };
  return (
    <Card title="Fiche Google" text="Gardez votre fiche Google à jour en 1 minute : vos textes sont prêts, copiez-les puis collez-les dans Google. (La mise à jour 100 % automatique demande une autorisation spéciale de Google : pas encore possible.)">
      <div className="mt-3 space-y-2">
        <div className="rounded-xl bg-cream p-3 text-sm">
          <p className="text-xs text-muted">Description</p>
          <p className="mt-1 line-clamp-3">{description}</p>
          <button type="button" onClick={() => copy("d", description)} className="mt-2 text-sm text-clic">{copied === "d" ? "Copié ✓" : "Copier la description"}</button>
        </div>
        {hours && (
          <div className="rounded-xl bg-cream p-3 text-sm">
            <p className="text-xs text-muted">Horaires</p>
            <p className="mt-1 whitespace-pre-line">{hours}</p>
            <button type="button" onClick={() => copy("h", hours)} className="mt-2 text-sm text-clic">{copied === "h" ? "Copié ✓" : "Copier les horaires"}</button>
          </div>
        )}
        {content.special?.text && (
          <div className="rounded-xl bg-cream p-3 text-sm">
            <p className="text-xs text-muted">Post « Nouveautés » (menu du jour)</p>
            <p className="mt-1 line-clamp-3 whitespace-pre-line">{content.special.text}</p>
            <button type="button" onClick={() => copy("s", `${content.special?.title}\n${content.special?.text}`)} className="mt-2 text-sm text-clic">{copied === "s" ? "Copié ✓" : "Copier le menu du jour"}</button>
          </div>
        )}
        <a href="https://business.google.com/locations" target="_blank" rel="noreferrer" className={`${primary} block text-center`}>Ouvrir ma fiche Google</a>
      </div>
    </Card>
  );
}
