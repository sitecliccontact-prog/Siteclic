"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { celebrate } from "@/components/Celebration";

export type Order = {
  id: string; site: string; name: string; phone: string; pickup: string; items: { name: string; qty: number; price: number }[];
  total: number; note: string; status: "nouvelle" | "prete" | "retiree" | "annulee"; created_at: string; online: boolean; paid: boolean;
};
export type Gift = { id: string; site: string; code: string; amount: number; buyer: string; recipient: string; created_at: string; used: boolean; paid: boolean };

const euros = (c: number) => `${(c / 100).toLocaleString("fr-FR", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })} €`;
const tel = (p: string) => p.replace(/[^\d+]/g, "");
const parisDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);

/** Jury-500 n°194 et 198 : jour et heure de retrait (le jour de la commande, à l'heure choisie). */
function pickupAt(o: Order) {
  return `${parisDay(new Date(o.created_at))}T${o.pickup || "00:00"}`;
}
function pickupDay(o: Order) {
  const d = parisDay(new Date(o.created_at));
  const today = parisDay(new Date());
  const tomorrow = parisDay(new Date(Date.now() + 86_400_000));
  const yesterday = parisDay(new Date(Date.now() - 86_400_000));
  if (d === today) return "Aujourd'hui";
  if (d === tomorrow) return "Demain";
  if (d === yesterday) return "Hier";
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
}
function late(o: Order) {
  const now = new Date();
  const nowKey = `${parisDay(now)}T${new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Paris" }).format(now)}`;
  return o.status === "nouvelle" && pickupAt(o) < nowKey;
}

const when = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date(iso));

export function OrdersBoard({ orders, gifts, multiSite }: { orders: Order[]; gifts: Gift[]; multiSite: boolean }) {
  const [list, setList] = useState(orders);
  const [cards, setCards] = useState(gifts);
  const [err, setErr] = useState("");
  const [cancelled, setCancelled] = useState<Order | null>(null);
  const router = useRouter();
  // Jury-500 n°178 : le tableau se met à jour tout seul toutes les 30 secondes.
  useEffect(() => setList(orders), [orders]);
  useEffect(() => setCards(gifts), [gifts]);
  useEffect(() => {
    let seen = Date.now();
    let turn = 0;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") { seen = Date.now(); router.refresh(); return; }
      // Page en arrière-plan : une fois par minute, pendant 4 heures (pour sonner quand même).
      if (++turn % 2 === 0 && Date.now() - seen < 4 * 3600_000) router.refresh();
    }, 30_000);
    return () => clearInterval(t);
  }, [router]);
  const sound = useOrderBell(orders);

  async function setStatus(o: Order, status: Order["status"]) {
    setErr("");
    setList((l) => l.map((x) => (x.id === o.id ? { ...x, status } : x)));
    const res = await fetch(`/api/commandes/${o.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }).catch(() => null);
    if (!res?.ok) { setErr("La modification n'est pas passée. Réessayez."); setList((l) => l.map((x) => (x.id === o.id ? o : x))); }
    else if (status === "retiree") celebrate("Commande remise");
    else if (status === "annulee" && o.status === "nouvelle") setCancelled(o);
  }
  async function setUsed(g: Gift, used: boolean) {
    setCards((l) => l.map((x) => (x.id === g.id ? { ...x, used } : x)));
    const res = await fetch(`/api/cartes-cadeaux/${g.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ used }) }).catch(() => null);
    if (!res?.ok) { setErr("La modification n'est pas passée. Réessayez."); setCards((l) => l.map((x) => (x.id === g.id ? g : x))); }
  }

  const active = list.filter((o) => o.status === "nouvelle" || o.status === "prete").sort((a, b) => pickupAt(a).localeCompare(pickupAt(b)));
  const done = list.filter((o) => o.status === "retiree" || o.status === "annulee");
  // Jury 29/12 n°32 : le nombre de commandes du jour, à côté du total (jour de Paris).
  const todayOrders = list.filter((o) => o.status !== "annulee" && parisDay(new Date(o.created_at)) === parisDay(new Date()));
  const todayTotal = todayOrders.reduce((s, o) => s + o.total, 0);

  return (
    <div className="mt-8 space-y-10">
      <div className="grid grid-cols-3 gap-3">
        <Stat n={String(active.filter((o) => o.status === "nouvelle").length)} label="à préparer" hot />
        <Stat n={euros(todayTotal)} label={todayOrders.length ? `${todayOrders.length} commande${todayOrders.length > 1 ? "s" : ""} aujourd'hui` : "aujourd'hui"} />
        <Stat n={String(cards.filter((g) => !g.used).length)} label={cards.filter((g) => !g.used).length > 1 ? "cartes cadeaux" : "carte cadeau"} />
      </div>
      <button type="button" role="switch" aria-checked={sound.on} onClick={sound.toggle}
        className="!mt-3 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-muted hover:text-ink">
        <span className={`h-2 w-2 rounded-full ${sound.on ? "bg-emerald-400" : "bg-ink/25"}`} />
        {sound.on ? "Son activé à chaque commande" : "Activer le son à chaque commande"}
      </button>
      {err && <p className="text-sm text-red-400">{err}</p>}
      {cancelled && (
        <div role="status" className="rounded-2xl border border-line bg-card p-4 text-sm">
          <p>Commande de <b>{cancelled.name}</b> annulée. Prévenez le client :</p>
          {/* Jury 01/01 n°14 : une commande déjà payée n'est pas remboursée toute seule. */}
          {cancelled.paid && <p className="mt-2 rounded-xl bg-red-500/10 px-3 py-2">Ce client a déjà payé {euros(cancelled.total)} en ligne. Le remboursement n&apos;est pas automatique : faites-le depuis votre <a href="https://dashboard.stripe.com/payments" target="_blank" rel="noreferrer" className="underline underline-offset-4">compte Stripe</a>.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={`sms:${tel(cancelled.phone)}?&body=${encodeURIComponent(`Bonjour ${cancelled.name.trim().split(" ")[0]}, nous sommes désolés : votre commande${cancelled.site ? ` chez ${cancelled.site}` : ""} ne peut pas être préparée.${cancelled.paid ? ` Nous vous remboursons ${euros(cancelled.total)}.` : ""} N'hésitez pas à nous appeler.`)}`}
              onClick={() => setCancelled(null)} className="rounded-full bg-emerald-500/90 px-4 py-2 font-medium text-onclic">Prévenir par SMS</a>
            <button onClick={() => setCancelled(null)} className="rounded-full border border-line px-4 py-2">Plus tard</button>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">À préparer</h2>
        {!active.length && <p className="mt-3 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">Aucune commande en cours. Elles arrivent ici dès qu&apos;un client commande sur votre site.</p>}
        <ul className="mt-3 space-y-2">{active.map((o) => <OrderCard key={o.id} o={o} multiSite={multiSite} onStatus={setStatus} />)}</ul>
      </div>

      <div>
        <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Cartes cadeaux vendues</h2>
        {!cards.length && <p className="mt-3 rounded-2xl border border-dashed border-line p-5 text-sm text-muted">Aucune carte cadeau pour le moment.</p>}
        <ul className="mt-3 space-y-2">
          {cards.map((g) => (
            <li key={g.id} className={`flex items-center gap-4 rounded-2xl border border-line bg-card p-4 ${g.used ? "opacity-60" : ""}`}>
              <div className="grid h-14 w-16 shrink-0 place-items-center rounded-xl bg-clic/15 font-display text-lg font-semibold text-clic">{euros(g.amount)}</div>
              <div className="min-w-0 flex-1">
                <p className="font-mono tracking-[0.15em]">{g.code}</p>
                <p className="text-sm text-muted">Pour {g.recipient || "—"} · de {g.buyer || "—"}{multiSite && g.site ? ` · ${g.site}` : ""}</p>
                <p className="text-xs text-muted">Achetée le {when(g.created_at)} · payée ✓</p>
              </div>
              <button onClick={() => setUsed(g, !g.used)} className={`shrink-0 rounded-full px-4 py-2 text-sm ${g.used ? "border border-line text-muted" : "bg-clic font-medium text-onclic"}`}>
                {g.used ? "Utilisée ✓" : "Marquer utilisée"}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {done.length > 0 && (
        <details>
          <summary className="cursor-pointer list-none text-xs font-medium uppercase tracking-[0.18em] text-muted">Remises et annulées ({done.length}) <span className="text-clic">+</span></summary>
          <ul className="mt-4 space-y-2 opacity-60">{done.map((o) => <OrderCard key={o.id} o={o} multiSite={multiSite} onStatus={setStatus} />)}</ul>
        </details>
      )}
    </div>
  );
}

/** Jury n°28 : petit son + titre de l'onglet qui clignote à l'arrivée d'une commande (tablette ouverte en cuisine). */
function useOrderBell(orders: Order[]) {
  const [on, setOn] = useState(false);
  const known = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const blink = useRef<{ stop: () => void; n: number } | null>(null);

  function ring() {
    try {
      const ctx = (audio.current ??= new AudioContext());
      void ctx.resume();
      [[880, 0], [1174, 0.18], [880, 0.5], [1174, 0.68]].forEach(([hz, at]) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        const t = ctx.currentTime + 0.05 + at;
        o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.45);
      });
    } catch { /* pas de son sur cet appareil */ }
  }

  useEffect(() => {
    try { setOn(localStorage.getItem("sc_son_commandes") === "1"); } catch {}
    // Le navigateur n'autorise le son qu'après un premier toucher sur la page.
    const unlock = () => { try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch {} };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      blink.current?.stop();
      void audio.current?.close().catch(() => null);
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    const before = known.current;
    known.current = new Set([...(before ?? []), ...orders.map((o) => o.id)]);
    const fresh = before ? orders.filter((o) => o.status === "nouvelle" && !before.has(o.id)).length : 0;
    if (!fresh) return;
    if (on) ring();
    const n = fresh + (blink.current?.n ?? 0);
    blink.current?.stop();
    const title = document.title;
    let flip = false;
    const show = () => { flip = !flip; document.title = flip ? `(${n}) Nouvelle${n > 1 ? "s" : ""} commande${n > 1 ? "s" : ""}` : title; };
    show();
    const t = setInterval(show, 1200);
    const stop = () => {
      clearInterval(t);
      document.title = title;
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("focus", stop);
      blink.current = null;
    };
    window.addEventListener("pointerdown", stop);
    window.addEventListener("focus", stop);
    blink.current = { stop, n };
  }, [orders]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand la liste change

  function toggle() {
    const next = !on;
    setOn(next);
    try { localStorage.setItem("sc_son_commandes", next ? "1" : "0"); } catch {}
    if (next) ring();
  }
  return { on, toggle };
}

function Stat({ n, label, hot }: { n: string; label: string; hot?: boolean }) {
  const on = hot && n !== "0";
  return (
    <div className={`rounded-2xl border p-4 ${on ? "border-clic/50 bg-clic/10" : "border-line bg-card"}`}>
      <p className={`font-display text-2xl font-semibold sm:text-3xl ${on ? "text-clic" : ""}`}>{n}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

function OrderCard({ o, multiSite, onStatus }: { o: Order; multiSite: boolean; onStatus: (o: Order, s: Order["status"]) => void }) {
  // Jury-500 n°179 : « Annuler » demande d'abord « Sûr ? ».
  const [sure, setSure] = useState(false);
  const ready = `Bonjour ${o.name.trim().split(" ")[0]}, votre commande${o.site ? ` chez ${o.site}` : ""} est prête ! Vous pouvez venir la chercher. À tout de suite.`;
  return (
    <li className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start gap-4">
        <div className={`grid h-16 w-[4.5rem] shrink-0 place-items-center rounded-xl text-center ${late(o) ? "bg-red-500/15" : "bg-ink/5"}`}>
          <span className="text-[11px] text-muted">{pickupDay(o)}</span>
          <span className="font-display text-lg font-semibold leading-none">{o.pickup.replace(":", "h")}</span>
          <span className={`text-[11px] ${late(o) ? "text-red-300" : "text-muted"}`}>{late(o) ? "en retard" : "retrait"}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{o.name}</p>
          <a href={`tel:${tel(o.phone)}`} className="text-sm text-muted underline-offset-4 hover:underline">{o.phone}</a>
          <ul className="mt-2 space-y-0.5 text-sm">
            {o.items.map((it, k) => <li key={k}><span className="text-clic">{it.qty}×</span> {it.name}</li>)}
          </ul>
          {o.note && <p className="mt-1 text-sm italic text-ink/70">« {o.note} »</p>}
          <p className="mt-2 text-sm">
            <span className="font-semibold">{euros(o.total)}</span>
            {o.paid ? <span className="ml-2 rounded-full bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">Payée en ligne ✓</span>
              : <span className="ml-2 rounded-full bg-ink/5 px-2 py-0.5 text-xs text-muted">{o.online ? "Paiement non terminé : à régler sur place" : "À régler sur place"}</span>}
            {multiSite && o.site && <span className="ml-2 text-xs text-muted">{o.site}</span>}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {o.status === "nouvelle" && (
          <>
            <button onClick={() => onStatus(o, "prete")} className="rounded-full bg-clic px-4 py-2 font-medium text-onclic">C&apos;est prêt</button>
            {sure ? (
              <>
                <button onClick={() => { setSure(false); onStatus(o, "annulee"); }} className="rounded-full bg-red-500/80 px-4 py-2 font-medium text-white">Oui, annuler</button>
                <button onClick={() => setSure(false)} className="rounded-full border border-line px-4 py-2">Non</button>
              </>
            ) : (
              <button onClick={() => setSure(true)} className="rounded-full border border-line px-4 py-2">Annuler</button>
            )}
          </>
        )}
        {o.status === "prete" && (
          <>
            <a href={`sms:${tel(o.phone)}?&body=${encodeURIComponent(ready)}`} className="rounded-full bg-emerald-500/90 px-4 py-2 font-medium text-onclic">Prévenir par SMS</a>
            <button onClick={() => onStatus(o, "retiree")} className="rounded-full border border-line px-4 py-2">Remise au client</button>
            {/* Jury 01/01 n°13 et 16 : « C'est prêt » touché par erreur, ou client jamais venu. */}
            <button onClick={() => onStatus(o, "nouvelle")} className="rounded-full border border-line px-4 py-2">Remettre à préparer</button>
            {sure ? (
              <>
                <button onClick={() => { setSure(false); onStatus(o, "annulee"); }} className="rounded-full bg-red-500/80 px-4 py-2 font-medium text-white">Oui, jamais retirée</button>
                <button onClick={() => setSure(false)} className="rounded-full border border-line px-4 py-2">Non</button>
              </>
            ) : (
              <button onClick={() => setSure(true)} className="rounded-full border border-line px-4 py-2">Jamais retirée</button>
            )}
          </>
        )}
        {(o.status === "retiree" || o.status === "annulee") && <span className="px-1 py-2 text-muted">{o.status === "retiree" ? "Remise ✓" : "Annulée"}</span>}
        <a href={`tel:${tel(o.phone)}`} className="rounded-full border border-line px-4 py-2">Appeler</a>
      </div>
    </li>
  );
}
