"use client";

import { PhoneWhy } from "./PhoneWhy";
import { useEffect, useMemo, useRef, useState } from "react";
import { friendlyError } from "@/lib/errors";
import { tr, type Lang } from "@/lib/site/i18n";
import { KINDS, itemOf, variantOf, type ComposeItem, type ComposeSettings } from "@/lib/site/compose";
import { priceCents } from "@/lib/site/schema";
import { ComposeArt, ItemIcon, type Phase } from "./ComposeArt";

/* Option « Compose ton… » sur le site : le visiteur compose (burger, poké, plat, gâteau, bouquet, coupe),
   la création se « ferme » (burger refermé et emballé, couvercle, cloche, boîte pâtissière, bouquet emballé, miroir),
   puis il commande, ou demande un rendez-vous chez le coiffeur. */

type Line = { picks: string[]; qty: number; message: string };
const euro = (c: number) => `${(c / 100).toLocaleString("fr-FR", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })} €`;

/** Les choix du commerçant, avec son nom et son prix, et le dessin du catalogue. */
export function offered(s: ComposeSettings) {
  return s.items.map((t) => {
    const it = itemOf(s.kind, t.id);
    return it ? { ...it, label: t.label || it.label, cents: priceCents(t.price) ?? 0 } : null;
  }).filter((x): x is ComposeItem & { cents: number } => Boolean(x));
}

function startPicks(s: ComposeSettings, all: ReturnType<typeof offered>) {
  return KINDS[s.kind].steps.filter((st) => st.min > 0).map((st) => all.find((i) => i.step === st.id)?.id).filter((x): x is string => Boolean(x));
}

/** Les textes selon le métier. */
function words(s: ComposeSettings, en: boolean) {
  const v = variantOf(s);
  const k = KINDS[s.kind];
  const fem = /^(salade|coupe|assiette)$/.test(v.id);
  const noun = en ? v.enNoun : v.noun;
  return {
    title: en ? v.en : v.title,
    noun,
    your: en ? `Your ${noun}` : `${fem ? "Votre" : "Votre"} ${noun}`,
    cta: en ? v.en : `Je compose ${fem ? "ma" : v.id === "pates" ? "mes" : "mon"} ${v.id === "pates" ? "pâtes" : noun}`,
    close: en ? k.closeEn : k.close,
    closing: en ? k.closingEn : k.closing,
    lead: en
      ? (k.booking ? "Choose the cut, the colour, the little extras. See the result, then book your appointment." : "Choose each layer, one by one, and watch it come together. Ready when you are.")
      : ({
        burger: "Le pain, la viande, le fromage, les garnitures : choisissez étage par étage et regardez-le se monter.",
        bowl: "Une base, une protéine, des garnitures fraîches et une sauce. Composé sous vos yeux, préparé à la minute.",
        plat: "Choisissez le plat, l'accompagnement et la sauce. Le chef le dresse pour vous.",
        gateau: "La taille, le biscuit, le nappage, le décor, et même un petit message. Le pâtissier le réalise pour vous.",
        bouquet: "Choisissez vos fleurs, le feuillage, le papier et le ruban. Le fleuriste le compose à la main.",
        coupe: "La coupe, la couleur, l'effet, les soins : voyez le résultat, puis demandez votre rendez-vous.",
      } as const)[s.kind],
    eyebrow: en ? "Made just for you" : "À composer soi-même",
  };
}

/** Section du site qui donne envie. */
export function ComposeTeaser({ settings, lang, ornament, brand }: { settings: ComposeSettings; lang?: Lang; ornament?: React.ReactNode; brand: string }) {
  const en = (lang ?? "fr") !== "fr";
  const all = offered(settings);
  const w = words(settings, en);
  const demo = useMemo(() => demoPicks(settings, all), [settings, all]);
  const from = priceCents(settings.price);
  return (
    <section id="compose-teaser" className="s-section cp-teaser">
      <style>{CP_CSS}</style>
      <div className="s-wrap cp-teaser-grid">
        <div data-r>
          {ornament}
          <p className="s-eyebrow">{w.eyebrow}</p>
          <h2 className="s-display s-h2">{w.title}</h2>
          <p className="s-lead">{w.lead}</p>
          <div className="cp-teaser-cta">
            <a href="#compose" className="s-btn">{w.cta}</a>
            {from ? <span className="cp-from">{en ? "from" : "à partir de"} <b>{euro(from)}</b></span> : null}
          </div>
        </div>
        <a href="#compose" className="cp-teaser-art" aria-label={w.cta} data-r>
          <div className="cp-halo" />
          <ComposeArt kind={settings.kind} picks={demo} brand={brand} className="cp-art cp-float" />
        </a>
      </div>
    </section>
  );
}

/** Une jolie sélection pour la vitrine (le premier de chaque étape + quelques garnitures). */
function demoPicks(s: ComposeSettings, all: ReturnType<typeof offered>) {
  // Coiffeur : une jolie coupe mi-longue avec un balayage donne plus envie qu'une coupe courte.
  if (s.kind === "coupe") {
    const want = ["mi-long", "long", "blond", "chatain", "balayage"].map((id) => all.find((i) => i.id === id)).filter((x): x is (typeof all)[number] => Boolean(x));
    const first = (step: string) => want.find((i) => i.step === step) ?? all.find((i) => i.step === step);
    return ["coupe", "couleur", "effet"].map(first).filter((x): x is (typeof all)[number] => Boolean(x));
  }
  const out: ComposeItem[] = [];
  for (const st of KINDS[s.kind].steps) {
    const of = all.filter((i) => i.step === st.id);
    const n = st.min > 0 ? Math.max(1, Math.min(st.max, st.id === "fleurs" ? 3 : 1)) : Math.min(st.max, st.id === "garniture" ? 4 : st.id === "decor" ? 3 : 1);
    out.push(...of.slice(s.kind === "gateau" && st.id === "taille" ? 1 : 0).slice(0, n));
  }
  return out;
}

/** La fenêtre de composition, ouverte par les liens #compose. */
export function ComposeStudio({ slug, brand, settings, online, lang }: { slug?: string; brand: string; settings: ComposeSettings; online: boolean; lang?: Lang }) {
  const en = (lang ?? "fr") !== "fr";
  const K = KINDS[settings.kind];
  const all = useMemo(() => offered(settings), [settings]);
  const w = words(settings, en);
  const base = priceCents(settings.price) ?? 0;
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"compose" | "closing" | "order" | "done">("compose");
  const [picks, setPicks] = useState<string[]>(() => startPicks(settings, all));
  const [fresh, setFresh] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [basket, setBasket] = useState<Line[]>([]);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneText, setDoneText] = useState("");
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const payOnline = online && !K.booking;

  useEffect(() => {
    const onClick = (e: Event) => {
      const a = (e.target as HTMLElement).closest('a[href="#compose"]');
      if (!a) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    if (window.location.hash === "#compose") setOpen(true);
    const back = new URLSearchParams(window.location.search).get("commande");
    if (back && window.location.hash === "#compose") {
      setOpen(true);
      if (back === "ok") { setPhase("done"); setDoneText(en ? "Thank you! Your order is paid." : `Merci ! C'est payé, ${brand} s'en occupe.`); }
      else setError(en ? "Payment was cancelled. Your order was not sent." : "Le paiement a été annulé : la commande n'est pas partie. Vous pouvez réessayer.");
      window.history.replaceState(null, "", window.location.pathname + "#compose");
    }
    return () => document.removeEventListener("click", onClick);
  }, [brand, en]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", esc); };
  }, [open]);

  const priceOf = (ids: string[]) => base + ids.reduce((n, id) => n + (all.find((i) => i.id === id)?.cents ?? 0), 0);
  const itemsOf = (ids: string[]) => ids.map((id) => all.find((i) => i.id === id)).filter((x): x is ComposeItem & { cents: number } => Boolean(x));

  function toggle(it: ComposeItem) {
    if (phase !== "compose") return;
    setHint("");
    const st = K.steps.find((s) => s.id === it.step)!;
    const inStep = picks.filter((id) => all.find((i) => i.id === id)?.step === st.id);
    if (picks.includes(it.id)) {
      if (inStep.length <= st.min) { if (st.max > 1) setHint(en ? "Keep at least one." : "Gardez-en au moins un."); return; }
      setPicks((p) => p.filter((x) => x !== it.id));
      return;
    }
    if (st.max === 1) {
      setPicks((p) => [...p.filter((x) => !inStep.includes(x)), it.id]);
    } else if (inStep.length >= st.max) {
      setHint(en ? `${st.max} maximum for this step.` : `${st.max} au maximum ici : retirez-en un pour en choisir un autre.`);
      return;
    } else setPicks((p) => [...p, it.id]);
    setFresh(settings.kind === "gateau" && it.step === "taille" ? Array.from({ length: it.n ?? 1 }, (_, i) => `tier-${i}`) : [it.id]);
    try { navigator.vibrate?.(12); } catch { /* pas de vibration */ }
  }

  function finish() {
    setPhase("closing");
    later(() => {
      setBasket((b) => [...b, { picks, qty: 1, message: message.trim() }]);
      setPhase("order");
    }, 2100);
  }

  function another() {
    setPicks(startPicks(settings, all)); setFresh([]); setMessage(""); setError(""); setPhase("compose");
  }

  const total = basket.reduce((s, l) => s + priceOf(l.picks) * l.qty, 0);
  const count = basket.reduce((s, l) => s + l.qty, 0);
  const tomorrow = useMemo(() => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(Date.now() + 86400000)), []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!count) return;
    const f = new FormData(e.currentTarget);
    setError("");
    if (!slug || slug.startsWith("exemple-")) {
      setPhase("done");
      setDoneText(`Ceci est un aperçu : une fois le site en ligne, ${brand} recevra cette ${K.booking ? "demande" : "commande"}.`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/commande", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug, name: String(f.get("name") ?? ""), phone: String(f.get("phone") ?? ""), pickup: String(f.get("pickup") ?? ""), email: String(f.get("email") ?? "").trim(),
          day: String(f.get("day") ?? ""), note: String(f.get("note") ?? ""), items: [], composes: basket,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "La demande n'est pas passée. Merci d'appeler directement.");
      if (typeof d.payUrl === "string" && d.payUrl.startsWith("https://")) { window.location.href = d.payUrl; return; }
      setPhase("done");
      setDoneText(K.booking
        ? (en ? "Thank you! Your request is sent. The salon will call you to confirm." : `Merci ! Votre demande est envoyée. ${brand} vous rappelle pour confirmer le rendez-vous.`)
        : (en ? "Thank you! Your order has been sent. You pay when you pick it up." : `Merci ! Votre commande est envoyée. ${d.when ? `À retirer ${d.when}. ` : ""}Vous payez sur place en la retirant chez ${brand}.`));
      setBasket([]);
    } catch (err) {
      setError(friendlyError(err, "La demande n'est pas passée."));
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  const shown = phase === "order" || phase === "done" ? basket[basket.length - 1]?.picks ?? picks : picks;
  const shownMsg = phase === "order" || phase === "done" ? basket[basket.length - 1]?.message ?? message : message;
  const artPhase: Phase = phase === "compose" ? "compose" : phase === "closing" ? "closing" : "closed";
  const current = priceOf(picks);
  const steps = K.steps.filter((st) => all.some((i) => i.step === st.id));

  return (
    <div className="cp-modal" role="dialog" aria-modal="true" aria-label={w.title}>
      <style>{CP_CSS}</style>
      <div className="cp-shell">
        <header className="cp-head">
          <div>
            <p className="cp-kicker">{brand}</p>
            <h2 className="s-display cp-title">
              {phase === "compose" ? w.title : phase === "closing" ? w.closing : phase === "order" ? (K.booking ? (en ? "Your appointment" : "Votre rendez-vous") : (en ? "Your order" : "Votre commande")) : (en ? "It's on!" : "C'est parti !")}
            </h2>
          </div>
          <button type="button" className="cp-x" onClick={() => setOpen(false)} aria-label={tr(lang, "Fermer")}>×</button>
        </header>

        <div className="cp-main">
          <div className={`cp-stage cp-k-${settings.kind}${phase === "order" ? " is-ready" : ""}`}>
            <div className="cp-halo" />
            <ComposeArt kind={settings.kind} picks={itemsOf(shown)} fresh={phase === "compose" ? fresh : []} phase={artPhase} brand={brand} message={shownMsg} className="cp-art" />
            {phase === "order" && <p className="cp-added">✓ {K.booking ? (en ? "Here's your new look" : "Voici votre nouvelle tête") : (en ? "Added to your order" : "Ajouté à votre commande")}</p>}
          </div>

          <div className="cp-side">
            {phase === "compose" && (
              <>
                {steps.map((st, n) => {
                  const of = all.filter((i) => i.step === st.id);
                  const chosen = picks.filter((id) => of.some((i) => i.id === id)).length;
                  return (
                    <div className="cp-block" key={st.id}>
                      <p className="cp-step"><b>{n + 1}</b>{en ? st.en : st.label}{st.max > 1 && <span className="cp-count">{chosen}/{st.max}</span>}</p>
                      <div className="cp-bowls" role={st.max === 1 ? "radiogroup" : undefined}>
                        {of.map((it) => {
                          const on = picks.includes(it.id);
                          return (
                            <button key={it.id} type="button" role={st.max === 1 ? "radio" : undefined} aria-checked={st.max === 1 ? on : undefined} aria-pressed={st.max === 1 ? undefined : on}
                              className={`cp-bowl-btn${on ? " on" : ""}`} onClick={() => toggle(it)}>
                              <span className="cp-bowl"><ItemIcon kind={settings.kind} it={it} />{on && <span className="cp-tick">✓</span>}</span>
                              <span className="cp-bowl-name">{en ? it.en : it.label}</span>
                              <span className="cp-bowl-price">{it.cents ? `+${euro(it.cents)}` : st.min > 0 ? (en ? "included" : "compris") : en ? "free" : "offert"}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {K.message && (
                  <label className="cp-block cp-msg">
                    <span className="cp-step"><b>{steps.length + 1}</b>{en ? K.message.en : K.message.label}</span>
                    <input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={22} placeholder={settings.kind === "gateau" ? (en ? "Happy birthday Léa" : "Joyeux anniversaire Léa") : (en ? "With love" : "Avec tout mon amour")} />
                  </label>
                )}
                {hint && <p className="cp-hint" role="status">{hint}</p>}
              </>
            )}

            {phase === "closing" && <p className="cp-wait">{w.closing}</p>}

            {phase === "order" && (
              <form onSubmit={submit} className="cp-form">
                <ul className="cp-lines">
                  {basket.map((l, i) => (
                    <li key={i}>
                      <ComposeArt kind={settings.kind} picks={itemsOf(l.picks)} phase="compose" rich={false} className="cp-thumb" />
                      <span className="cp-line-txt">
                        <b>{w.your}{basket.length > 1 ? ` n°${i + 1}` : ""} · {euro(priceOf(l.picks))}</b>
                        <small>{itemsOf(l.picks).map((t) => (en ? t.en : t.label).toLowerCase()).join(", ")}{l.message ? ` · « ${l.message} »` : ""}</small>
                      </span>
                      {!K.booking && (
                        <span className="s-stepper s-stepper-sm">
                          <button type="button" aria-label="Moins" onClick={() => setBasket((b) => b.flatMap((x, j) => (j !== i ? [x] : x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : [])))}>−</button>
                          <output>{l.qty}</output>
                          <button type="button" aria-label="Plus" onClick={() => setBasket((b) => b.map((x, j) => (j === i ? { ...x, qty: Math.min(10, x.qty + 1) } : x)))}>+</button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {!K.booking && basket.length < 6 && <button type="button" className="cp-another" onClick={another}>+ {en ? `Build another ${w.noun}` : `Composer un autre ${w.noun === "salade" || w.noun === "assiette" ? "plat" : w.noun}`}</button>}
                {K.booking && <button type="button" className="cp-another" onClick={() => { setBasket([]); another(); }}>↺ {en ? "Change my choices" : "Changer mes choix"}</button>}
                {count > 0 && (
                  <>
                    <div className="s-field-row">
                      <label className="s-field"><span>{tr(lang, "Nom")}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
                      <label className="s-field"><span>{tr(lang, "Téléphone")}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /><PhoneWhy lang={lang} /></label>
                    </div>
                    <div className="s-field-row">
                      {K.date && <label className="s-field"><span>{K.booking ? (en ? "Preferred day" : "Jour souhaité") : (en ? "Pickup day" : "Jour de retrait")}</span><input name="day" type="date" required min={tomorrow} defaultValue={tomorrow} /></label>}
                      <label className="s-field"><span>{K.booking ? (en ? "Preferred time" : "Heure souhaitée") : (en ? "Pickup time" : "Heure de retrait")}</span><input name="pickup" type="time" required step={900} defaultValue={K.booking ? "10:00" : K.date ? "11:00" : "12:30"} /></label>
                    </div>
                    <label className="s-field"><span>E-mail <em>{tr(lang, "(facultatif)")}</em></span><input name="email" type="email" autoComplete="email" maxLength={120} placeholder={en ? "To receive a summary" : "Pour recevoir le récapitulatif"} /></label>
                    <label className="s-field"><span>{tr(lang, "Message")} <em>{tr(lang, "(facultatif)")}</em></span><textarea name="note" rows={2} maxLength={300} placeholder={K.booking ? (en ? "Photo inspiration, hair length…" : "Longueur actuelle, une photo d'inspiration…") : (en ? "Allergies, delivery…" : "Allergies, précisions…")} /></label>
                    {error && <p className="s-modal-error" role="alert">{error}</p>}
                    <button className="s-btn s-btn-full" disabled={busy}>{busy ? tr(lang, "Envoi…") : K.booking ? `${en ? "Request this appointment" : "Demander ce rendez-vous"} · ${euro(total)}` : `${payOnline ? (en ? "Pay" : "Payer") : (en ? "Order" : "Commander")} · ${euro(total)}`}</button>
                    <p className="s-modal-note">{K.booking ? (en ? "Indicative price. You pay at the salon." : "Prix indicatif, vous payez au salon.") : payOnline ? (en ? "Secure payment by Stripe." : "Paiement sécurisé par Stripe.") : (en ? "Pay when you pick up your order." : "Vous payez sur place, en retirant votre commande.")}</p>
                  </>
                )}
              </form>
            )}

            {phase === "done" && (
              <div className="cp-done">
                <p className="s-display cp-done-title">{doneText}</p>
                {error && <p className="s-modal-error" role="alert">{error}</p>}
                <button type="button" className="s-btn" onClick={() => { setOpen(false); setBasket([]); another(); }}>{tr(lang, "Fermer")}</button>
              </div>
            )}
          </div>
        </div>

        {phase === "compose" && (
          <div className="cp-bar">
            <div className="cp-bar-price">
              <small>{itemsOf(picks).map((t) => (en ? t.en : t.label)).slice(0, 4).join(" · ")}{picks.length > 4 ? "…" : ""}</small>
              <b key={current} className="s-display cp-price">{euro(current)}</b>
            </div>
            <button type="button" className="s-btn" onClick={finish}>{w.close}</button>
          </div>
        )}
      </div>
    </div>
  );
}

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const GRAIN = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);
const STONE = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='4' seed='4'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .1 -.02'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);

/* Les animations utilisent « translate » et « scale » (et pas « transform ») : elles s'ajoutent aux positions des dessins SVG. */
const CP_CSS = `
@keyframes cp-drop{0%{opacity:0;translate:0 -46px;scale:1.6}55%{opacity:1}78%{translate:0 2px;scale:.94}100%{opacity:1;translate:0 0;scale:1}}
@keyframes cp-fall{0%{opacity:0;translate:0 -170px}60%{opacity:1;translate:0 4px}78%{translate:0 -3px}100%{opacity:1;translate:0 0}}
@keyframes cp-hover{0%,100%{translate:0 -40px}50%{translate:0 -48px}}
@keyframes cp-fall-top{0%{translate:0 -44px}55%{translate:0 3px}75%{translate:0 -4px}100%{translate:0 0}}
@keyframes cp-pick{0%,40%{opacity:0;translate:0 -70px}75%{opacity:1;translate:0 4px}100%{opacity:1;translate:0 0}}
@keyframes cp-wrap{0%,55%{translate:0 140px}85%{translate:0 -6px}100%{translate:0 0}}
@keyframes cp-pour{from{opacity:0;scale:.6}to{opacity:1;scale:1}}
@keyframes cp-lid{0%{opacity:0;translate:0 -90px;scale:1.25}70%{opacity:1;translate:0 3px;scale:.99}100%{opacity:1;translate:0 0;scale:1}}
@keyframes cp-cloche{0%{opacity:0;translate:0 -300px}65%{opacity:1;translate:0 5px}82%{translate:0 -4px}100%{opacity:1;translate:0 0}}
@keyframes cp-box{0%{translate:0 -460px}65%{translate:0 6px}82%{translate:0 -4px}100%{translate:0 0}}
@keyframes cp-grow{0%{opacity:0;scale:.1}70%{opacity:1;scale:1.08}100%{opacity:1;scale:1}}
@keyframes cp-fold{0%{scale:1 1}100%{scale:.86 1}}
@keyframes cp-pop{0%{opacity:0;scale:.3}70%{opacity:1;scale:1.1}100%{opacity:1;scale:1}}
@keyframes cp-fade{from{opacity:0}to{opacity:1}}
@keyframes cp-spark{0%{opacity:0;scale:.2}50%{opacity:1;scale:1}100%{opacity:0;scale:.6}}
@keyframes cp-shine{from{translate:-40px 0}to{translate:700px 0}}
@keyframes cp-flame{0%,100%{scale:1 1}50%{scale:.86 1.12}}
@keyframes cp-float{0%,100%{translate:0 0}50%{translate:0 -8px}}
@keyframes cp-in{from{opacity:0}to{opacity:1}}
@keyframes cp-thump{0%{scale:1}35%{scale:.985}70%{scale:1.006}100%{scale:1}}
.cp-in,.cp-pour,.cp-grow,.cp-pop,.cp-fold,.cp-flame,.cp-sparkle{transform-box:fill-box;transform-origin:center}
.cp-grow{transform-origin:50% 100%}
.cp-fold{transform-origin:50% 0}
.cp-flame{transform-origin:50% 100%;animation:cp-flame 1.2s ease-in-out infinite}
.cp-in{animation:cp-drop .6s cubic-bezier(.2,.9,.3,1.2) both}
.cp-fall{animation:cp-fall .7s cubic-bezier(.3,.8,.3,1) both}
.cp-hover{animation:cp-hover 3.2s ease-in-out infinite;opacity:.96}
.cp-fall-top{animation:cp-fall-top .7s cubic-bezier(.4,0,.3,1) both}
.cp-pick{animation:cp-pick 1.2s ease-out both}
.cp-wrap{animation:cp-wrap 1.9s cubic-bezier(.3,.8,.3,1) both}
.cp-pour{animation:cp-pour .7s ease-out both}
.cp-lid{animation:cp-lid 1.1s cubic-bezier(.3,.8,.3,1) .25s both}
.cp-cloche{animation:cp-cloche 1.2s cubic-bezier(.3,.8,.3,1) .2s both}
.cp-box{animation:cp-box 1.3s cubic-bezier(.3,.8,.3,1) .2s both}
.cp-grow{animation:cp-grow .65s cubic-bezier(.2,.9,.3,1.1) both}
.cp-fold{animation:cp-fold .9s ease-in-out both}
.cp-pop{animation:cp-pop .6s cubic-bezier(.2,.9,.3,1.3) both}
svg .cp-pop{animation-delay:.7s}
.cp-fade{animation:cp-fade .6s ease both}
.cp-sparkle{animation:cp-spark .9s ease both}
.cp-shine{animation:cp-shine 1.6s ease-in-out .2s both}
.cp-float{animation:cp-float 6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.cp-in,.cp-fall,.cp-hover,.cp-fall-top,.cp-pick,.cp-wrap,.cp-pour,.cp-lid,.cp-cloche,.cp-box,.cp-grow,.cp-fold,.cp-pop,.cp-fade,.cp-sparkle,.cp-shine,.cp-float,.cp-flame{animation:none}.cp-hover{translate:0 -40px}}

.cp-art{width:100%;height:auto;overflow:visible;display:block}
.cp-halo{position:absolute;inset:8% 8% 0;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--accent,#c2410c) 30%,transparent),transparent);filter:blur(30px);opacity:.55;pointer-events:none}
.cp-icon{width:100%;height:100%;display:block}

.cp-teaser{position:relative;overflow:hidden}
.cp-teaser-grid{display:grid;gap:clamp(36px,6cqi,80px);align-items:center}
@container (min-width:860px){.cp-teaser-grid{grid-template-columns:1fr 1fr}}
.cp-teaser-cta{display:flex;align-items:center;flex-wrap:wrap;gap:18px 22px;margin-top:28px}
.cp-from{font-size:14px;color:var(--muted)}.cp-from b{color:var(--ink);font-size:18px;margin-left:4px}
.cp-teaser-art{position:relative;display:block;max-width:460px;margin:0 auto;width:100%;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.cp-teaser-art:hover{transform:translateY(-6px)}

.cp-modal{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;overflow-x:hidden;overflow-x:clip;overscroll-behavior:contain;color:#f6f1ea;animation:cp-in .35s ease;
  background:${GRAIN},${STONE},radial-gradient(90% 55% at 50% 22%,#423c37 0%,#2a2623 45%,#171514 80%,#100f0e 100%);background-attachment:fixed}
.cp-modal::before{content:"";position:fixed;inset:0;pointer-events:none;background:radial-gradient(60% 40% at 50% 26%,rgba(255,200,130,.13),transparent 70%)}
.cp-shell{position:relative;max-width:1120px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;padding:18px 18px 0}
.cp-head{position:relative;z-index:4;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:4px 2px 6px}
.cp-kicker{margin:0 0 4px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:color-mix(in srgb,var(--accent) 70%,#fff)}
.cp-title{margin:0;font-size:clamp(28px,7.5vw,46px);line-height:1.05;color:#fff}
.cp-x{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;font-size:24px;line-height:1;cursor:pointer}
.cp-main{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;flex:1;align-content:start}
@media (min-width:900px){.cp-main{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:48px;align-items:start;padding-top:18px}.cp-stage{position:sticky;top:24px}}
.cp-stage{position:relative;z-index:1;max-width:min(500px,78vw);width:100%;margin:0 auto;padding:6px 0}
@media (max-width:899px){.cp-stage{position:sticky;top:0;z-index:3;max-width:none;padding:4px 0 10px;margin:0 -18px;width:auto;background:linear-gradient(#1d1b19 82%,rgba(29,27,25,0))}
  .cp-stage .cp-art{max-width:min(310px,40vh);margin:0 auto}.cp-stage .cp-halo{inset:4% 20% 10%}}
.cp-stage.is-ready .cp-art{animation:cp-thump .55s ease-out}
.cp-added{position:relative;margin:6px 0 0;text-align:center;font-size:14px;color:#bfe7c4;animation:cp-in .4s ease both}
.cp-side{position:relative;z-index:2;padding-bottom:110px}
.cp-block{margin:0 0 18px}
.cp-step{display:flex;align-items:center;gap:10px;margin:0 0 10px;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.75)}
.cp-step b{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--accent);color:#fff;font-size:12px;letter-spacing:0}
.cp-count{margin-left:auto;font-size:12px;color:rgba(255,255,255,.55);letter-spacing:.04em}
.cp-bowls{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:10px 8px}
@media (max-width:899px){.cp-bowls{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;padding:2px 2px 8px;margin:0 -18px;padding-left:18px;scrollbar-width:none}.cp-bowls::-webkit-scrollbar{display:none}.cp-bowl-btn{flex:0 0 84px;scroll-snap-align:start}}
.cp-bowl-btn{display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 4px 10px;border-radius:18px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.035);color:#f6f1ea;cursor:pointer;transition:transform .2s,background .2s,border-color .2s}
.cp-bowl-btn:hover{transform:translateY(-2px);background:rgba(255,255,255,.06)}
.cp-bowl-btn.on{border-color:color-mix(in srgb,var(--accent) 80%,#fff);background:color-mix(in srgb,var(--accent) 16%,transparent)}
.cp-bowl{position:relative;width:62px;height:62px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}
.cp-tick{position:absolute;right:-2px;top:-2px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--accent);color:#fff;font-size:11px;animation:cp-pop .3s both}
.cp-bowl-name{font-size:12px;line-height:1.2;text-align:center;min-height:2.4em}
.cp-bowl-price{font-size:11px;color:rgba(255,255,255,.55)}
.cp-hint{margin:6px 0 0;font-size:13px;color:#ffd7a8}
.cp-msg input{width:100%;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;padding:12px 14px;font-size:16px;font-family:Georgia,serif;font-style:italic}
.cp-wait{margin:30px 0;text-align:center;font-size:17px;color:rgba(255,255,255,.75);animation:cp-in .4s ease both}
.cp-form{display:grid;gap:12px;color:var(--ink,#111);background:var(--bg,#fff);border-radius:22px;padding:18px;box-shadow:0 30px 60px -20px rgba(0,0,0,.6)}
.cp-lines{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.cp-lines li{display:flex;align-items:center;gap:12px}
.cp-thumb{width:58px;height:58px;flex:none}
.cp-line-txt{flex:1;display:grid;gap:2px;font-size:14px}.cp-line-txt small{color:var(--muted);font-size:12px;line-height:1.35}
.cp-another{justify-self:start;border:1px dashed var(--line,#ccc);background:none;border-radius:999px;padding:9px 14px;font-size:14px;color:inherit;cursor:pointer}
.cp-done{text-align:center;padding:30px 10px}.cp-done-title{font-size:24px;line-height:1.3;margin:0 0 22px;color:#fff}
.cp-bar{position:sticky;bottom:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:14px;margin:0 -18px;padding:14px 18px calc(14px + env(safe-area-inset-bottom));background:rgba(16,15,14,.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top:1px solid rgba(255,255,255,.08)}
.cp-bar-price{display:grid;min-width:0}.cp-bar-price small{font-size:12px;color:rgba(255,255,255,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cp-price{font-size:26px;color:#fff;animation:cp-pop .35s both}
`;
