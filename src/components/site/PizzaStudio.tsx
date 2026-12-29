"use client";

import { PhoneWhy } from "./PhoneWhy";
import { useEffect, useMemo, useRef, useState } from "react";
import { friendlyError } from "@/lib/errors";
import { tr, type Lang } from "@/lib/site/i18n";
import { BASE_INFO, TOPPING_INFO, type PizzaBase, type PizzaSettings, type PizzaTopping } from "@/lib/site/pizza";
import { priceCents } from "@/lib/site/schema";
import { Piece, PieceBowl, PizzaArt, SauceBowl } from "./PizzaArt";

/* Option « Compose ta pizza » : le visiteur choisit sa base, pose ses ingrédients sur la pizza,
   ferme la boîte, puis commande (même circuit que la commande à emporter). */

type Line = { base: PizzaBase; toppings: PizzaTopping[]; qty: number };
const euro = (c: number) => `${(c / 100).toLocaleString("fr-FR", { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })} €`;

function prices(s: PizzaSettings) {
  const base = priceCents(s.price) ?? 0;
  const top = new Map(s.toppings.map((t) => [t.id, priceCents(t.price) ?? 0]));
  return { base, top, of: (l: { toppings: PizzaTopping[] }) => base + l.toppings.reduce((n, t) => n + (top.get(t) ?? 0), 0) };
}

const label = (id: PizzaTopping, en: boolean) => (en ? TOPPING_INFO[id].en : TOPPING_INFO[id].label);
const baseLabel = (b: PizzaBase, en: boolean) => (en ? BASE_INFO[b].en : BASE_INFO[b].label);

/** Section du site qui donne envie : la boîte ouverte, une pizza qui tourne doucement. */
export function PizzaTeaser({ settings, lang, ornament }: { settings: PizzaSettings; lang?: Lang; ornament?: React.ReactNode }) {
  const en = (lang ?? "fr") !== "fr";
  const have = settings.toppings.map((t) => t.id);
  const wish: PizzaTopping[] = ["mozzarella", "tomates-cerises", "champignons", "olives", "basilic"];
  const demo = wish.filter((w) => have.includes(w));
  const shown = demo.length >= 3 ? demo : have.slice(0, 5);
  const from = priceCents(settings.price);
  return (
    <section id="composer-pizza" className="s-section pz-teaser">
      <style>{PZ_CSS}</style>
      <div className="s-wrap pz-teaser-grid">
        <div className="pz-teaser-text" data-r>
          {ornament}
          <p className="s-eyebrow">{en ? "Build your own" : "À composer soi-même"}</p>
          <h2 className="s-display s-h2">{en ? "Your pizza, your way" : "Votre pizza, à votre façon"}</h2>
          <p className="s-lead">{en
            ? "Pick the base, add what you love, one ingredient at a time. We bake it for you, ready to take away."
            : "Choisissez la base, posez vos ingrédients un à un. Nous la préparons pour vous, prête à emporter."}</p>
          <div className="pz-teaser-cta">
            <a href="#composer" className="s-btn">{en ? "Build my pizza" : "Je compose ma pizza"}</a>
            {from ? <span className="pz-from">{en ? "from" : "à partir de"} <b>{euro(from)}</b></span> : null}
          </div>
        </div>
        <a href="#composer" className="pz-teaser-art" aria-label={en ? "Build my pizza" : "Je compose ma pizza"} data-r>
          <div className="pz-table"><Decor /><div className="pz-box pz-box-sm"><div className="pz-paper" /><div className="pz-floor"><PizzaArt base={settings.bases[0]} toppings={shown} className="pz-pie pz-spin" /></div></div></div>
        </a>
      </div>
    </section>
  );
}

/** La fenêtre « Composez votre pizza », ouverte par les liens #composer. */
export function PizzaStudio({ slug, brand, settings, online, lang }: { slug?: string; brand: string; settings: PizzaSettings; online: boolean; lang?: Lang }) {
  const en = (lang ?? "fr") !== "fr";
  const P = useMemo(() => prices(settings), [settings]);
  const avail = settings.toppings.map((t) => t.id);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"compose" | "closing" | "order" | "done">("compose");
  const [base, setBase] = useState<PizzaBase>(settings.bases[0]);
  const [tops, setTops] = useState<PizzaTopping[]>([]);
  const [fresh, setFresh] = useState<PizzaTopping[]>([]);
  const [leaving, setLeaving] = useState<PizzaTopping[]>([]);
  const [basket, setBasket] = useState<Line[]>([]);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneText, setDoneText] = useState("");
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Ouverture par un lien #composer (bouton du site), et retour du paiement en ligne.
  useEffect(() => {
    const onClick = (e: Event) => {
      const a = (e.target as HTMLElement).closest('a[href="#composer"]');
      if (!a) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener("click", onClick);
    if (window.location.hash === "#composer") setOpen(true);
    const back = new URLSearchParams(window.location.search).get("commande");
    if (back && window.location.hash === "#composer") {
      setOpen(true);
      if (back === "ok") { setPhase("done"); setDoneText(en ? "Thank you! Your pizza is paid and on its way to the oven." : `Merci ! Votre pizza est payée, ${brand} la prépare.`); }
      else setError(en ? "Payment was cancelled. Your order was not sent." : "Le paiement a été annulé : la commande n'est pas partie. Vous pouvez réessayer.");
      window.history.replaceState(null, "", window.location.pathname + "#composer");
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

  function toggle(id: PizzaTopping) {
    if (phase !== "compose") return;
    setHint("");
    if (tops.includes(id)) {
      setTops((t) => t.filter((x) => x !== id));
      setLeaving((l) => [...l, id]);
      later(() => setLeaving((l) => l.filter((x) => x !== id)), 420);
      return;
    }
    if (tops.length >= settings.max) {
      setHint(en ? `${settings.max} ingredients maximum.` : `${settings.max} ingrédients maximum : retirez-en un pour en ajouter un autre.`);
      return;
    }
    setLeaving((l) => l.filter((x) => x !== id));
    setTops((t) => [...t, id]);
    setFresh([id]);
    try { navigator.vibrate?.(12); } catch { /* pas de vibration : tant pis */ }
  }

  function closeBox() {
    setPhase("closing");
    later(() => {
      setBasket((b) => [...b, { base, toppings: tops, qty: 1 }]);
      setPhase("order");
    }, 1900);
  }

  function another() {
    setTops([]); setFresh([]); setLeaving([]); setBase(settings.bases[0]); setError("");
    setPhase("compose");
  }

  const total = basket.reduce((s, l) => s + P.of(l) * l.qty, 0);
  const count = basket.reduce((s, l) => s + l.qty, 0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!count) return;
    const f = new FormData(e.currentTarget);
    setError("");
    if (!slug || slug.startsWith("exemple-")) {
      setPhase("done");
      setDoneText(`Ceci est un aperçu : une fois le site en ligne, ${brand} recevra cette commande.`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/commande", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug, name: String(f.get("name") ?? ""), phone: String(f.get("phone") ?? ""), pickup: String(f.get("pickup") ?? ""), email: String(f.get("email") ?? "").trim(),
          note: String(f.get("note") ?? ""), items: [], pizzas: basket,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "La commande n'est pas passée. Merci d'appeler directement.");
      if (typeof d.payUrl === "string" && d.payUrl.startsWith("https://")) { window.location.href = d.payUrl; return; }
      setPhase("done");
      setDoneText(en ? `Thank you! Your order has been sent. ${d.when ? `Pickup: ${d.when}. ` : ""}You pay when you pick it up.` : `Merci ! Votre commande est envoyée. ${d.when ? `À retirer ${d.when}. ` : ""}Vous payez sur place en la retirant chez ${brand}.`);
      setBasket([]);
    } catch (err) {
      setError(friendlyError(err, "La commande n'est pas passée."));
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;
  const closed = phase !== "compose";
  const current = P.of({ toppings: tops });
  const shownBase = phase === "order" || phase === "done" ? basket[basket.length - 1]?.base ?? base : base;
  const shownTops = phase === "order" || phase === "done" ? basket[basket.length - 1]?.toppings ?? tops : tops;

  return (
    <div className="pz-modal" role="dialog" aria-modal="true" aria-label={en ? "Build your pizza" : "Composez votre pizza"}>
      <style>{PZ_CSS}</style>
      <div className="pz-shell">
        <header className="pz-head">
          <div>
            <p className="pz-kicker">{en ? `The pizza workshop · ${brand}` : `L'atelier pizza · ${brand}`}</p>
            <h2 className="s-display pz-title">
              {phase === "compose" ? (en ? "Build yours" : "Composez la vôtre") : phase === "closing" ? (en ? "Into the box…" : "On ferme la boîte…") : phase === "order" ? (en ? "Your order" : "Votre commande") : (en ? "It's on!" : "C'est parti !")}
            </h2>
          </div>
          <button type="button" className="pz-x" onClick={() => setOpen(false)} aria-label={tr(lang, "Fermer")}>×</button>
        </header>

        <div className="pz-main">
          <div className={`pz-stage${closed ? " is-closed" : ""}${phase === "order" || phase === "done" ? " is-ready" : ""}`}>
            <div className="pz-table">
            <Decor />
            <div className="pz-box">
              <div className="pz-paper" />
              <div className="pz-floor">
                <PizzaArt base={shownBase} toppings={shownTops} className="pz-pie" animate={phase === "compose"} fresh={fresh} leaving={leaving} />
              </div>
              <div className="pz-lid" aria-hidden>
                <div className="pz-lid-face pz-lid-in" />
                <div className="pz-lid-face pz-lid-out">
                  <LidPrint brand={brand} en={en} />
                  <span className="pz-seal"><b>{en ? "Made" : "Faite"}</b>{en ? "for you" : "pour vous"}</span>
                </div>
              </div>
              <div className="pz-steam" aria-hidden><i /><i /><i /></div>
            </div>
            </div>
            {phase === "order" && <p className="pz-added">✓ {en ? "Added to your order" : "Ajoutée à votre commande"}</p>}
          </div>

          <div className="pz-side">
            {phase === "compose" && (
              <>
                {settings.bases.length > 1 && (
                  <div className="pz-block">
                    <p className="pz-step"><b>1</b>{en ? "The base" : "La base"}</p>
                    <div className="pz-bases" role="radiogroup">
                      {settings.bases.map((b) => (
                        <button key={b} type="button" role="radio" aria-checked={b === base} className={`pz-bowl-btn${b === base ? " on" : ""}`} onClick={() => setBase(b)}>
                          <span className="pz-bowl"><SauceBowl base={b} /></span>
                          <span className="pz-bowl-name">{baseLabel(b, en)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="pz-block">
                  <p className="pz-step"><b>{settings.bases.length > 1 ? 2 : 1}</b>{en ? "Your toppings" : "Vos ingrédients"}<span className="pz-count">{tops.length}/{settings.max}</span></p>
                  <div className="pz-bowls">
                    {avail.map((id) => {
                      const on = tops.includes(id);
                      const pr = P.top.get(id) ?? 0;
                      return (
                        <button key={id} type="button" aria-pressed={on} className={`pz-bowl-btn${on ? " on" : ""}`} onClick={() => toggle(id)}>
                          <span className="pz-bowl"><PieceBowl id={id} />{on && <span className="pz-tick">✓</span>}</span>
                          <span className="pz-bowl-name">{label(id, en)}</span>
                          <span className="pz-bowl-price">{pr ? `+${euro(pr)}` : en ? "free" : "offert"}</span>
                        </button>
                      );
                    })}
                  </div>
                  {hint && <p className="pz-hint" role="status">{hint}</p>}
                </div>
              </>
            )}

            {phase === "closing" && <p className="pz-wait">{en ? "Closing the box…" : "Votre pizza est dans sa boîte…"}</p>}

            {phase === "order" && (
              <form onSubmit={submit} className="pz-form">
                <ul className="pz-lines">
                  {basket.map((l, i) => (
                    <li key={i}>
                      <PizzaArt base={l.base} toppings={l.toppings} className="pz-thumb" rich={false} />
                      <span className="pz-line-txt">
                        <b>{en ? `Pizza ${i + 1}` : `Pizza n°${i + 1}`} · {euro(P.of(l))}</b>
                        <small>{baseLabel(l.base, en)}{l.toppings.length ? `, ${l.toppings.map((t) => label(t, en).toLowerCase()).join(", ")}` : ""}</small>
                      </span>
                      <span className="s-stepper s-stepper-sm">
                        <button type="button" aria-label="Moins" onClick={() => setBasket((b) => b.flatMap((x, j) => (j !== i ? [x] : x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : [])))}>−</button>
                        <output>{l.qty}</output>
                        <button type="button" aria-label="Plus" onClick={() => setBasket((b) => b.map((x, j) => (j === i ? { ...x, qty: Math.min(10, x.qty + 1) } : x)))}>+</button>
                      </span>
                    </li>
                  ))}
                </ul>
                {basket.length < 8 && <button type="button" className="pz-another" onClick={another}>+ {en ? "Build another pizza" : "Composer une autre pizza"}</button>}
                {count > 0 && (
                  <>
                    <div className="s-field-row">
                      <label className="s-field"><span>{tr(lang, "Nom")}</span><input name="name" autoComplete="name" required maxLength={80} /></label>
                      <label className="s-field"><span>{tr(lang, "Téléphone")}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /><PhoneWhy lang={lang} /></label>
                    </div>
                    <label className="s-field"><span>{en ? "Pickup time" : "Heure de retrait"}</span><input name="pickup" type="time" required step={900} defaultValue="19:30" /></label>
                    <label className="s-field"><span>E-mail <em>{tr(lang, "(facultatif)")}</em></span><input name="email" type="email" autoComplete="email" maxLength={120} placeholder={en ? "To receive a summary" : "Pour recevoir le récapitulatif"} /></label>
                    <label className="s-field"><span>{tr(lang, "Message")} <em>{tr(lang, "(facultatif)")}</em></span><textarea name="note" rows={2} maxLength={300} placeholder={en ? "Well done, allergies…" : "Bien cuite, allergies…"} /></label>
                    {error && <p className="s-modal-error" role="alert">{error}</p>}
                    <button className="s-btn s-btn-full" disabled={busy}>{busy ? tr(lang, "Envoi…") : `${online ? (en ? "Pay" : "Payer") : (en ? "Order" : "Commander")} · ${euro(total)}`}</button>
                    <p className="s-modal-note">{online ? (en ? "Secure payment by Stripe." : "Paiement sécurisé par Stripe.") : (en ? "Pay when you pick up your order." : "Vous payez sur place, en retirant votre commande.")}</p>
                  </>
                )}
              </form>
            )}

            {phase === "done" && (
              <div className="pz-done">
                <p className="s-display pz-done-title">{doneText}</p>
                {error && <p className="s-modal-error" role="alert">{error}</p>}
                <button type="button" className="s-btn" onClick={() => { setOpen(false); setBasket([]); another(); }}>{tr(lang, "Fermer")}</button>
              </div>
            )}
          </div>
        </div>

        {phase === "compose" && (
          <div className="pz-bar">
            <div className="pz-bar-price">
              <small>{tops.length ? tops.map((t) => label(t, en)).slice(0, 4).join(" · ") + (tops.length > 4 ? "…" : "") : baseLabel(base, en)}</small>
              <b key={current} className="s-display pz-price">{euro(current)}</b>
            </div>
            <button type="button" className="s-btn" onClick={closeBox}>{en ? "Close the box" : "Fermer la boîte"}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Mise en scène autour de la boîte : farine, basilic, tomates cerises (comme sur un plan de travail). */
function Decor() {
  const u = "pzdecor";
  return (
    <svg className="pz-decor" viewBox="0 0 128 128" aria-hidden>
      <defs>
        <radialGradient id={`${u}tom`} cx="45%" cy="40%" r="60%"><stop offset="0%" stopColor="#ff7a5c" /><stop offset="70%" stopColor="#e8432f" /><stop offset="100%" stopColor="#b9251a" /></radialGradient>
        <linearGradient id={`${u}leaf`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#4fae4f" /><stop offset="55%" stopColor="#2e7d32" /><stop offset="100%" stopColor="#1d5a20" /></linearGradient>
        <filter id={`${u}sh`} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx=".4" dy=".9" stdDeviation=".7" floodColor="#000" floodOpacity=".6" /></filter>
      </defs>
      <g filter={`url(#${u}sh)`}>
        <g transform="translate(116 12) rotate(35) scale(.42)"><Piece id="basilic" seed="decor-1" u={u} /></g>
        <g transform="translate(122 22) rotate(-20) scale(.34)"><Piece id="basilic" seed="decor-2" u={u} /></g>
        <g transform="translate(9 14) rotate(-40) scale(.36)"><Piece id="basilic" seed="decor-3" u={u} /></g>
        <g transform="translate(118 112) scale(.42)"><circle r={11} fill={`url(#${u}tom)`} /><path d="M-3,-10 l3,3 l3,-3 M0,-7 l0,-4" stroke="#2f6b2a" strokeWidth={1.6} fill="none" strokeLinecap="round" /><ellipse cx={-4} cy={-3} rx={3.2} ry={1.6} fill="#fff" opacity=".35" /></g>
        <g transform="translate(108 120) scale(.36)"><circle r={11} fill={`url(#${u}tom)`} /><ellipse cx={-4} cy={-3} rx={3.2} ry={1.6} fill="#fff" opacity=".35" /></g>
      </g>
    </svg>
  );
}

/** Le dessus de la boîte : imprimé aux couleurs du restaurant. */
function LidPrint({ brand, en }: { brand: string; en: boolean }) {
  return (
    <div className="pz-print">
      <svg viewBox="0 0 200 200" className="pz-print-ring" aria-hidden>
        <defs><path id="pz-ring-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
        <circle cx={100} cy={100} r={92} fill="none" stroke="currentColor" strokeWidth={1.4} />
        <circle cx={100} cy={100} r={64} fill="none" stroke="currentColor" strokeWidth={0.8} strokeDasharray="2 4" />
        <text fontSize={10.5} letterSpacing={2.8} fill="currentColor" fontWeight={600}>
          <textPath href="#pz-ring-path" textLength={484} lengthAdjust="spacing">{en ? "HANDMADE · BAKED FOR YOU · FRESH FROM THE OVEN · " : "FAITE MAIN · RIEN QUE POUR VOUS · SORTIE DU FOUR · "}</textPath>
        </text>
      </svg>
      <div className="pz-print-mid">
        <svg viewBox="0 0 60 40" className="pz-print-slice" aria-hidden>
          <path d="M6,8 Q30,-2 54,8 L30,38Z" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
          <path d="M9,12 Q30,4 51,12" fill="none" stroke="currentColor" strokeWidth={1.2} />
          <circle cx={24} cy={17} r={2.6} fill="currentColor" /><circle cx={35} cy={20} r={2.2} fill="currentColor" /><circle cx={30} cy={28} r={1.8} fill="currentColor" />
        </svg>
        <span className="s-display pz-print-brand">{brand}</span>
        <span className="pz-print-sub">{en ? "Pizza" : "Pizza"}</span>
      </div>
    </div>
  );
}

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
/** Grain de pierre (plan de travail) et fibres du carton : bruit SVG, aucune image à charger. */
const GRAIN = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .09 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);
const STONE = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='4' seed='4'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .1 -.02'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);
const FIBRE = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9 .045' numOctaves='2' seed='9' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .32 0 0 0 0 .2 0 0 0 0 .08 0 0 0 .5 -.12'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);
const PAPER = svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.018' numOctaves='3' seed='2'/><feDiffuseLighting surfaceScale='2.2' lighting-color='#fbf7ee'><feDistantLight azimuth='225' elevation='60'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`);

const PZ_CSS = `
@keyframes pz-drop{0%{opacity:0;transform:translateY(-46px) scale(1.7) rotate(-25deg)}55%{opacity:1}78%{transform:translateY(2px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes pz-lift{to{opacity:0;transform:translateY(-30px) scale(1.4)}}
@keyframes pz-spread{0%{opacity:.4;transform:scale(.12) rotate(-60deg)}100%{opacity:1;transform:none}}
@keyframes pz-turn{to{transform:rotate(360deg)}}
@keyframes pz-steam{0%{opacity:0;transform:translateY(10px) scaleX(.8)}30%{opacity:.55}100%{opacity:0;transform:translateY(-70px) scaleX(1.4)}}
@keyframes pz-pop{0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:none}}
@keyframes pz-in{from{opacity:0}to{opacity:1}}
.pz-in{transform-box:fill-box;transform-origin:center;animation:pz-drop .6s cubic-bezier(.2,.9,.3,1.2) both}
.pz-out{transform-box:fill-box;transform-origin:center;animation:pz-lift .32s ease-in forwards}
.pz-sauce{transform-origin:200px 200px;animation:pz-spread .8s cubic-bezier(.2,.8,.2,1) both}
@keyframes pz-ladle{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.pz-ladle{stroke-dasharray:1 1;animation:pz-ladle 1.15s cubic-bezier(.45,.1,.3,1) both}
@keyframes pz-melt{0%{opacity:0;transform:translateY(-40px) scale(1.5) rotate(-20deg)}55%{opacity:1;transform:translateY(2px) scale(.78)}100%{opacity:1;transform:none}}
.pz-melt{animation:pz-melt .8s cubic-bezier(.2,.85,.3,1) both}
@keyframes pz-thump{0%{transform:none}35%{transform:scale(.985) translateY(2px)}70%{transform:scale(1.004)}100%{transform:none}}
@keyframes pz-seal{0%{opacity:0;transform:rotate(-14deg) scale(1.8)}60%{opacity:1;transform:rotate(-14deg) scale(.92)}100%{opacity:1;transform:rotate(-14deg) scale(1)}}
@keyframes pz-tick{0%{transform:translateY(6px);opacity:.3}100%{transform:none;opacity:1}}
.pz-spin{animation:pz-turn 60s linear infinite}
@media (prefers-reduced-motion:reduce){.pz-in,.pz-out,.pz-sauce,.pz-spin,.pz-ladle,.pz-melt{animation:none}.pz-ladle{stroke-dasharray:none}}

.pz-box{position:relative;z-index:1;aspect-ratio:1;width:100%;border-radius:5px;background:
  ${FIBRE},
  linear-gradient(135deg,rgba(255,240,210,.16),transparent 45%,rgba(60,30,5,.12)),
  #c89d64;
  box-shadow:
    inset 0 0 0 2px #d9b47c,
    inset 0 0 0 10px #b98a50,
    inset 0 0 0 11px rgba(80,48,15,.6),
    inset 0 22px 26px -8px rgba(50,24,4,.6),
    inset 14px 0 22px -12px rgba(50,24,4,.4),
    inset -10px 0 18px -12px rgba(50,24,4,.3),
    0 2px 0 #9c7240,
    0 40px 70px -24px rgba(0,0,0,.8),0 14px 26px -8px rgba(0,0,0,.5);
  transform-style:preserve-3d}
.pz-box::before,.pz-box::after{content:"";position:absolute;width:26px;height:26px;pointer-events:none;background:linear-gradient(135deg,transparent 48%,rgba(80,48,15,.4) 50%,transparent 53%)}
.pz-box::before{top:11px;left:11px}
.pz-box::after{right:11px;top:11px;transform:scaleX(-1)}
.pz-paper{position:absolute;inset:6%;border-radius:2px;transform:rotate(-2.2deg);background:${PAPER},#efe3cb;background-size:cover;opacity:.78;mix-blend-mode:multiply;
  box-shadow:0 1px 2px rgba(60,30,5,.35),0 6px 14px -6px rgba(60,30,5,.45)}
.pz-paper::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.35) 46%,transparent 60%),radial-gradient(60% 50% at 50% 50%,rgba(200,140,60,.18),transparent 70%)}
.pz-stage.is-ready .pz-box{animation:pz-thump .55s ease-out}
.pz-table{position:relative;max-width:440px;margin:0 auto}
.pz-decor{position:absolute;inset:-14%;width:128%;height:128%;z-index:0;pointer-events:none}
.pz-stage .pz-table{max-width:none;transform-style:preserve-3d}
.pz-floor{position:absolute;inset:4.5%;display:grid;place-items:center}
.pz-pie{width:100%;height:100%;overflow:visible}
.pz-box-sm{max-width:440px;margin:0 auto}

.pz-teaser{position:relative;overflow:hidden}
.pz-teaser-grid{display:grid;gap:clamp(36px,6cqi,80px);align-items:center}
@container (min-width:860px){.pz-teaser-grid{grid-template-columns:1fr 1fr}}
.pz-teaser-cta{display:flex;align-items:center;flex-wrap:wrap;gap:18px 22px;margin-top:28px}
.pz-from{font-size:14px;color:var(--muted)}.pz-from b{color:var(--ink);font-size:18px;margin-left:4px}
.pz-teaser-art{display:block;perspective:1200px;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.pz-teaser-art .pz-box{transform:rotateX(14deg) rotateZ(-4deg)}
.pz-teaser-art:hover{transform:translateY(-6px)}

.pz-modal{position:fixed;inset:0;z-index:2147483000;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;color:#f6f1ea;animation:pz-in .35s ease;
  background:${GRAIN},${STONE},radial-gradient(90% 55% at 50% 22%,#423c37 0%,#2a2623 45%,#171514 80%,#100f0e 100%);background-attachment:fixed}
.pz-modal::before{content:"";position:fixed;inset:0;pointer-events:none;background:radial-gradient(60% 40% at 50% 26%,rgba(255,200,130,.13),transparent 70%)}
.pz-shell{position:relative;max-width:1120px;margin:0 auto;min-height:100%;display:flex;flex-direction:column;padding:18px 18px 0}
.pz-head{position:relative;z-index:4;display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:4px 2px 6px}
.pz-kicker{margin:0 0 4px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:color-mix(in srgb,var(--accent) 70%,#fff)}
.pz-title{margin:0;font-size:clamp(28px,7.5vw,46px);line-height:1.05;color:#fff}
.pz-x{flex:none;width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.06);color:#fff;font-size:24px;line-height:1;cursor:pointer}
.pz-main{display:grid;gap:18px;flex:1;align-content:start}
@media (min-width:900px){.pz-main{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:48px;align-items:start;padding-top:18px}.pz-stage{position:sticky;top:24px}}

.pz-stage{position:relative;z-index:1;perspective:1600px;perspective-origin:50% 35%;padding:clamp(40px,11vw,70px) clamp(10px,4vw,28px) 6px;max-width:min(520px,82vw);width:100%;margin:0 auto}
.pz-lid{position:absolute;inset:0;transform-origin:50% 0;transform:translateZ(4px) rotateX(-97deg);transform-style:preserve-3d;transition:transform 1.25s cubic-bezier(.55,.05,.25,1);pointer-events:none}
.pz-stage.is-closed .pz-lid{transform:translateZ(4px) rotateX(0deg)}
.pz-lid-face{position:absolute;inset:0;border-radius:6px;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.pz-lid-in{transform:rotateX(180deg);background:${FIBRE},linear-gradient(180deg,#a87c45,#cba06a 60%,#bb8d52);box-shadow:inset 0 0 0 8px rgba(120,80,35,.35)}
.pz-lid-out{background:
  ${FIBRE},
  radial-gradient(80% 70% at 35% 25%,rgba(255,240,210,.22),transparent 60%),
  linear-gradient(160deg,#d4ab72,#c59a60 70%,#b98d55);
  box-shadow:inset 0 0 0 1px rgba(90,55,20,.5),inset 0 -10px 24px rgba(90,55,20,.25),0 10px 30px rgba(0,0,0,.35);
  color:color-mix(in srgb,var(--accent) 55%,#3b1608);display:grid;place-items:center}
.pz-print{position:relative;width:78%;aspect-ratio:1;display:grid;place-items:center;mix-blend-mode:multiply;opacity:.92}
.pz-seal{position:absolute;right:7%;bottom:7%;width:24%;aspect-ratio:1;border-radius:50%;display:grid;place-content:center;text-align:center;gap:1px;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--accent) 70%,#fff),var(--accent) 60%,color-mix(in srgb,var(--accent) 70%,#000));color:var(--on-accent);font-size:clamp(8px,2.3vw,11px);letter-spacing:.12em;text-transform:uppercase;font-weight:600;box-shadow:0 2px 0 rgba(0,0,0,.15),0 6px 14px rgba(0,0,0,.3),inset 0 0 0 3px rgba(255,255,255,.25),inset 0 0 0 4px rgba(0,0,0,.12);opacity:0;transform:rotate(-14deg)}
.pz-seal b{font-family:var(--display),serif;font-size:1.7em;letter-spacing:0;text-transform:none;line-height:1}
.pz-stage.is-ready .pz-seal{animation:pz-seal .55s .25s cubic-bezier(.2,.9,.3,1.2) both}
.pz-print-ring{position:absolute;inset:0;width:100%;height:100%}
.pz-print-mid{display:grid;justify-items:center;gap:4px;text-align:center;max-width:62%}
.pz-print-slice{width:clamp(30px,10%,54px);height:auto}
.pz-print-brand{font-size:clamp(18px,6vw,34px);line-height:1.05;word-break:break-word}
.pz-print-sub{font-size:10px;letter-spacing:.4em;text-transform:uppercase;font-weight:600;opacity:.85}
.pz-steam{position:absolute;left:0;right:0;top:-10px;height:0;display:flex;justify-content:center;gap:34px;pointer-events:none}
.pz-steam i{width:16px;height:56px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.55),transparent);filter:blur(6px);opacity:0}
.pz-stage.is-ready .pz-steam i{animation:pz-steam 2.8s ease-out infinite}
.pz-stage.is-ready .pz-steam i:nth-child(2){animation-delay:.9s}.pz-stage.is-ready .pz-steam i:nth-child(3){animation-delay:1.7s}
.pz-added{margin:16px 0 0;text-align:center;font-weight:600;font-size:14px;color:color-mix(in srgb,var(--accent) 60%,#fff);animation:pz-pop .5s ease both}

.pz-side{padding-bottom:16px}
.pz-block{margin-top:8px}
.pz-block+.pz-block{margin-top:22px}
.pz-step{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.78)}
.pz-step b{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--accent);color:var(--on-accent);font-size:12px;letter-spacing:0}
.pz-count{margin-left:auto;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.55);letter-spacing:0}
.pz-bases{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:10px}
.pz-bowls{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 8px}
@media (min-width:560px){.pz-bowls{grid-template-columns:repeat(5,minmax(0,1fr))}}
/* Téléphone : tout tient sur un écran, la pizza reste visible pendant qu'on choisit (ingrédients en bande qui défile). */
@media (max-width:899px){
  .pz-shell{padding-top:12px}
  .pz-title{font-size:clamp(26px,7vw,34px)}
  .pz-stage{max-width:min(78vw,40dvh);padding-top:clamp(26px,6.5vw,44px)}
  .pz-main{gap:10px;grid-template-columns:minmax(0,1fr)}
  .pz-side{min-width:0}
  .pz-block{margin-top:4px}.pz-block+.pz-block{margin-top:12px}
  .pz-step{margin-bottom:8px;font-size:12px}
  .pz-bases{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
  .pz-bases .pz-bowl-btn{grid-template-columns:auto auto;align-items:center;gap:8px;padding:5px 12px 5px 5px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);flex:none}
  .pz-bases .pz-bowl-btn.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,transparent)}
  .pz-bases .pz-bowl{width:36px}
  .pz-bases .pz-bowl-btn.on .pz-bowl{box-shadow:0 4px 10px -4px rgba(0,0,0,.7);transform:none}
  .pz-bases .pz-bowl-name{min-height:0;font-size:13px;white-space:nowrap}
  .pz-bowls{grid-template-columns:none;grid-auto-flow:column;grid-template-rows:repeat(2,auto);grid-auto-columns:78px;gap:6px 4px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;margin:0 -18px;padding:4px 18px 2px;
    mask-image:linear-gradient(90deg,transparent,#000 14px,#000 calc(100% - 28px),transparent)}
  .pz-bowls::-webkit-scrollbar,.pz-bases::-webkit-scrollbar{display:none}
  .pz-bowls .pz-bowl-btn{scroll-snap-align:start;padding:4px 2px 4px}
  .pz-bowls .pz-bowl{width:62px}
  .pz-bowl-name{font-size:11.5px;min-height:2.3em}
  .pz-side{padding-bottom:6px}
}
.pz-bowl-btn{display:grid;justify-items:center;gap:5px;padding:6px 2px 8px;border:0;border-radius:16px;background:transparent;color:#f6f1ea;cursor:pointer;font:inherit;-webkit-tap-highlight-color:transparent;transition:transform .2s}
.pz-bowl-btn:active{transform:scale(.94)}
.pz-bowl{position:relative;width:min(72px,100%);aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle at 50% 44%,#3a3835 0 50%,#2b2927 60%,#201f1d 67%,#57534e 70%,#2e2c2a 82%,#1a1918 100%);
  box-shadow:0 10px 18px -6px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.12);transition:box-shadow .25s,transform .25s}
.pz-bowl svg{position:absolute;inset:10%;width:80%;height:80%}
.pz-bowl-btn.on .pz-bowl{box-shadow:0 0 0 3px var(--accent),0 10px 22px -6px color-mix(in srgb,var(--accent) 70%,transparent);transform:translateY(-2px)}
.pz-tick{position:absolute;top:-4px;right:-4px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font-size:12px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.pz-bowl-name{font-size:12px;line-height:1.2;text-align:center;min-height:2.4em}
.pz-bowl-price{font-size:11px;color:rgba(255,255,255,.55);margin-top:-2px}
.pz-hint{margin:12px 0 0;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.08);font-size:13px}
.pz-wait{text-align:center;color:rgba(255,255,255,.7);margin:12px 0}

.pz-bar{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:14px;margin:0 -18px;padding:14px 18px calc(14px + env(safe-area-inset-bottom));
  background:linear-gradient(180deg,rgba(20,18,17,.0),rgba(20,18,17,.92) 26%,#141211);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.pz-bar-price{display:grid;min-width:0}
.pz-bar-price small{font-size:12px;color:rgba(255,255,255,.6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pz-bar-price b{font-size:28px;line-height:1.1;color:#fff;display:inline-block}
.pz-price{animation:pz-tick .35s cubic-bezier(.2,.8,.2,1)}
.pz-bar .s-btn{flex:none}

.pz-form{display:grid;gap:4px}
.pz-modal .s-field span{color:rgba(255,255,255,.75)}
.pz-modal .s-field input,.pz-modal .s-field textarea{background:rgba(255,255,255,.06);color:#fff;border-color:rgba(255,255,255,.18)}
.pz-modal .s-modal-note{color:rgba(255,255,255,.55)}
.pz-modal .s-stepper{border-color:rgba(255,255,255,.2);color:#fff}
.pz-modal .s-stepper{background:transparent}.pz-modal .s-stepper button{color:#fff;background:transparent}.pz-modal .s-stepper output{color:#fff;background:transparent}
.pz-lines{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:10px}
.pz-lines li{display:flex;align-items:center;gap:12px;padding:10px;border-radius:16px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);animation:pz-pop .45s ease both}
.pz-thumb{width:56px;height:56px;flex:none}
.pz-line-txt{display:grid;gap:2px;min-width:0;flex:1}
.pz-line-txt b{font-size:15px}
.pz-line-txt small{font-size:12px;line-height:1.35;color:rgba(255,255,255,.6)}
.pz-another{justify-self:start;margin:4px 0 14px;padding:10px 16px;border-radius:999px;border:1px dashed rgba(255,255,255,.35);background:transparent;color:#fff;font:inherit;font-size:14px;cursor:pointer}
.pz-done{display:grid;gap:22px;justify-items:start;padding:8px 0 30px}
.pz-done-title{font-size:clamp(24px,6vw,34px);line-height:1.15;margin:0;color:#fff}
`;
