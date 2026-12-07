"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { friendlyError } from "@/lib/errors";
import { tr, type Lang } from "@/lib/site/i18n";
import { BASE_INFO, TOPPING_INFO, type PizzaBase, type PizzaSettings, type PizzaTopping } from "@/lib/site/pizza";
import { priceCents } from "@/lib/site/schema";
import { PieceBowl, PizzaArt, SauceBowl } from "./PizzaArt";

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
          <div className="pz-box pz-box-sm"><div className="pz-floor"><PizzaArt base={settings.bases[0]} toppings={shown} className="pz-pie pz-spin" /></div></div>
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
          slug, name: String(f.get("name") ?? ""), phone: String(f.get("phone") ?? ""), pickup: String(f.get("pickup") ?? ""),
          note: String(f.get("note") ?? ""), items: [], pizzas: basket,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "La commande n'est pas passée. Merci d'appeler directement.");
      if (typeof d.payUrl === "string" && d.payUrl.startsWith("https://")) { window.location.href = d.payUrl; return; }
      setPhase("done");
      setDoneText(en ? "Thank you! Your order has been sent. You pay when you pick it up." : `Merci ! Votre commande est envoyée. Vous payez sur place en la retirant chez ${brand}.`);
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
            <div className="pz-box">
              <div className="pz-floor">
                <PizzaArt base={shownBase} toppings={shownTops} className="pz-pie" animate={phase === "compose"} fresh={fresh} leaving={leaving} />
              </div>
              <div className="pz-lid" aria-hidden>
                <div className="pz-lid-face pz-lid-in" />
                <div className="pz-lid-face pz-lid-out">
                  <LidPrint brand={brand} en={en} />
                </div>
              </div>
              <div className="pz-steam" aria-hidden><i /><i /><i /></div>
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
                      <PizzaArt base={l.base} toppings={l.toppings} className="pz-thumb" />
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
                      <label className="s-field"><span>{tr(lang, "Téléphone")}</span><input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} /></label>
                    </div>
                    <label className="s-field"><span>{en ? "Pickup time" : "Heure de retrait"}</span><input name="pickup" type="time" required step={900} defaultValue="19:30" /></label>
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
              <b className="s-display">{euro(current)}</b>
            </div>
            <button type="button" className="s-btn" onClick={closeBox}>{en ? "Close the box" : "Fermer la boîte"}</button>
          </div>
        )}
      </div>
    </div>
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
.pz-spin{animation:pz-turn 60s linear infinite}
@media (prefers-reduced-motion:reduce){.pz-in,.pz-out,.pz-sauce,.pz-spin{animation:none}}

.pz-box{position:relative;aspect-ratio:1;width:100%;border-radius:6px;background:
  linear-gradient(135deg,rgba(255,255,255,.08),transparent 40%),
  repeating-linear-gradient(90deg,rgba(90,55,20,.05) 0 2px,transparent 2px 7px),
  #c69a62;
  box-shadow:inset 0 0 0 9px #b5864d,inset 0 0 0 10px rgba(90,55,20,.55),inset 0 18px 28px -6px rgba(60,30,5,.55),inset 0 -6px 14px rgba(60,30,5,.25),0 30px 60px -20px rgba(0,0,0,.65),0 8px 18px rgba(0,0,0,.35);
  transform-style:preserve-3d}
.pz-box::before,.pz-box::after{content:"";position:absolute;width:24px;height:24px;border:1px solid rgba(90,55,20,.35);pointer-events:none}
.pz-box::before{top:10px;left:10px;border-width:0 1px 1px 0;transform:skew(0)}
.pz-box::after{right:10px;bottom:10px;border-width:1px 0 0 1px}
.pz-floor{position:absolute;inset:7%;display:grid;place-items:center}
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

.pz-modal{position:fixed;inset:0;z-index:2147483000;overflow:auto;overscroll-behavior:contain;color:#f6f1ea;animation:pz-in .3s ease;
  background:radial-gradient(120% 70% at 30% 0%,#3b3633 0%,#211e1c 55%,#141211 100%)}
.pz-modal::before{content:"";position:fixed;inset:0;pointer-events:none;opacity:.5;background:
  radial-gradient(circle at 20% 30%,rgba(255,255,255,.05) 0 1px,transparent 1.5px) 0 0/9px 9px,
  radial-gradient(circle at 70% 60%,rgba(255,255,255,.04) 0 1px,transparent 1.5px) 0 0/13px 13px}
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
.pz-lid-in{transform:rotateX(180deg);background:linear-gradient(180deg,#b88b52,#d1a86f 60%,#c39556);box-shadow:inset 0 0 0 8px rgba(120,80,35,.35)}
.pz-lid-out{background:
  linear-gradient(135deg,rgba(255,255,255,.14),transparent 45%),
  repeating-linear-gradient(90deg,rgba(90,55,20,.045) 0 2px,transparent 2px 7px),
  #cfa66d;
  box-shadow:inset 0 0 0 1px rgba(90,55,20,.5),inset 0 -10px 24px rgba(90,55,20,.25),0 10px 30px rgba(0,0,0,.35);
  color:color-mix(in srgb,var(--accent) 55%,#3b1608);display:grid;place-items:center}
.pz-print{position:relative;width:78%;aspect-ratio:1;display:grid;place-items:center}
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
.pz-bar-price b{font-size:28px;line-height:1.1;color:#fff}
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
