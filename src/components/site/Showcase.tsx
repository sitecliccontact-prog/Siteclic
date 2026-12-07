"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { responsive } from "@/lib/site/photo-sizes";
import type { SiteContent } from "@/lib/site/schema";
import { SHOWCASE_CSS } from "./showcase-css";

/* Vitrine (07/12/2026) : réalisations d'un artisan ou d'un paysagiste, biens d'une agence immobilière.
   Grandes cartes photo qui défilent de côté, filtres par catégorie, chiffres clés, fiche détaillée avec photos.
   Sans programme (site téléchargé) : toutes les cartes restent visibles et défilent au doigt. Aucun coût IA. */

type Data = NonNullable<SiteContent["showcase"]>;
type Item = Data["items"][number];
const pick = (lang?: string) => (fr: string, en: string) => ((lang ?? "fr") !== "fr" ? en : fr);
const two = (n: number) => String(n).padStart(2, "0");

/** Titre avec un mot en italique : entre *étoiles*, sinon le dernier mot.
    Chaque mot est dans un petit cache : il monte à sa place quand le titre arrive à l'écran. */
export function italicTitle(title: string): ReactNode {
  const t = title.trim();
  const parts: { text: string; em: boolean }[] = /\*[^*]+\*/.test(t)
    ? t.split(/(\*[^*]+\*)/).filter(Boolean).map((x) => (x.startsWith("*") && x.endsWith("*") ? { text: x.slice(1, -1), em: true } : { text: x, em: false }))
    : t.lastIndexOf(" ") < 0 ? [{ text: t, em: true }] : [{ text: t.slice(0, t.lastIndexOf(" ")), em: false }, { text: t.slice(t.lastIndexOf(" ") + 1), em: true }];
  let k = 0;
  return parts.flatMap((p, i) => p.text.split(/(\s+)/).filter(Boolean).map((w, j) => {
    if (/^\s+$/.test(w)) return <Fragment key={`${i}-${j}`}> </Fragment>;
    const n = k++;
    return <span key={`${i}-${j}`} className="sc-w"><span style={{ "--i": n } as CSSProperties}>{p.em ? <em>{w}</em> : w}</span></span>;
  }));
}

export const SHOWCASE_DEFAULT_TITLE = { realisations: "Des projets qui *nous ressemblent*", biens: "Des lieux où l'on *se voit vivre*" } as const;

/** Chiffre clé qui défile jusqu'à sa valeur quand il arrive à l'écran (« 15 ans », « 320 », « 4,9/5 », « +1 200 »). */
function CountUp({ value }: { value: string }) {
  const m = value.match(/^(\D*?)(\d{1,3}(?:[\s. ]\d{3})+(?:,\d+)?|\d+(?:,\d+)?)(.*)$/);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!m || !el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [, pre, num, post] = m;
    const decimals = num.includes(",") ? num.split(",")[1].length : 0;
    const target = Number(num.replace(/[\s. ]/g, "").replace(",", "."));
    if (!Number.isFinite(target) || target === 0) return;
    const fmt = (v: number) => pre + new Intl.NumberFormat("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v).replace(/ /g, " ") + post;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setShown(fmt(0));
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / 1600);
        setShown(fmt(target * (1 - Math.pow(1 - k, 4))));
        if (k < 1) raf = requestAnimationFrame(step); else setShown(value);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <span ref={ref}>{shown}</span>;
}

function waNumber(raw?: string) {
  let n = (raw ?? "").replace(/[^\d+]/g, "");
  if (n.startsWith("+")) n = n.slice(1);
  else if (n.startsWith("00")) n = n.slice(2);
  else if (/^0[1-9]\d{8}$/.test(n)) n = `33${n.slice(1)}`;
  return /^\d{8,15}$/.test(n) ? n : "";
}

export function Showcase({ data, brand, phone, email, whatsapp, lang }: { data: Data; brand: string; phone?: string; email?: string; whatsapp?: string; lang?: string }) {
  const L = pick(lang);
  const homes = data.kind === "biens";
  const items = useMemo(() => data.items.filter((it) => it.title.trim() && it.photos.some((p) => /^https?:\/\//.test(p))), [data.items]);
  const cats = useMemo(() => [...new Set(items.map((it) => it.cat.trim()).filter(Boolean))], [items]);
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [at, setAt] = useState(0);
  const [progress, setProgress] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(false);
  const shown = items.map((it, i) => ({ it, i })).filter((x) => !cat || x.it.cat.trim() === cat);

  // Les cartes montent à leur place quand la vitrine arrive à l'écran (sans programme : tout est visible tout de suite).
  useEffect(() => {
    setLive(true);
    const el = track.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /** Parallaxe : dans chaque carte, la photo glisse un peu moins vite que la carte. */
  const parallax = () => {
    const el = track.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    el.querySelectorAll<HTMLElement>(".sc-card").forEach((c) => {
      const r = c.getBoundingClientRect();
      const k = (r.left + r.width / 2 - (box.left + box.width / 2)) / box.width;
      c.style.setProperty("--px", Math.max(-1, Math.min(1, k)).toFixed(3));
    });
  };
  useEffect(() => {
    parallax();
    window.addEventListener("resize", parallax);
    return () => window.removeEventListener("resize", parallax);
  });

  // Ordinateur : on attrape la rangée à la souris, et un rond « Voir » suit le pointeur.
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !track.current) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const c = cursor.current, el = track.current;
    if (c && el) {
      const r = el.getBoundingClientRect();
      c.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`;
    }
    const d = drag.current;
    if (!d || !el) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) { d.moved = true; el.classList.add("is-drag"); }
    if (d.moved) el.scrollLeft = d.left - dx;
  };
  const onUp = () => {
    const el = track.current;
    if (el?.classList.contains("is-drag")) {
      el.classList.remove("is-drag");
      // On se cale sur la carte la plus proche.
      const first = el.querySelector<HTMLElement>(".sc-card");
      if (first) {
        const w = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
        el.scrollTo({ left: Math.round(el.scrollLeft / w) * w, behavior: "smooth" });
      }
    }
    setTimeout(() => { drag.current = null; }, 0);
  };

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    parallax();
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 1);
    const first = el.querySelector<HTMLElement>(".sc-card");
    const w = first ? first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0") : el.clientWidth;
    setAt(Math.min(shown.length - 1, Math.round(el.scrollLeft / Math.max(1, w))));
  };
  useEffect(() => {
    track.current?.scrollTo({ left: 0, behavior: "smooth" });
    setAt(0);
    requestAnimationFrame(onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat]);
  const go = (d: number) => {
    const el = track.current;
    const first = el?.querySelector<HTMLElement>(".sc-card");
    if (!el || !first) return;
    el.scrollBy({ left: d * (first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0")), behavior: "smooth" });
  };

  if (!items.length) return null;
  const title = data.title.trim() || SHOWCASE_DEFAULT_TITLE[data.kind];
  const count = (c: string) => items.filter((it) => !c || it.cat.trim() === c).length;
  return (
    <section id="vitrine" ref={root} className={`s-section sc ${homes ? "sc-homes" : "sc-works"}${live ? " sc-live" : ""}${seen ? " sc-seen" : ""}`}>
      <style>{SHOWCASE_CSS}</style>
      <div className="s-wrap">
        <div className="sc-head" data-r>
          <div>
            <p className="s-eyebrow">{homes ? L("Nos biens", "Our properties") : L("Nos réalisations", "Our work")}<span className="sc-total">{two(items.length)}</span></p>
            <h2 className="s-display s-h2 sc-h">{italicTitle(title)}</h2>
          </div>
          {data.intro.trim() && <p className="sc-intro">{data.intro}</p>}
        </div>
        {data.stats.length > 0 && (
          <dl className={`sc-stats n${data.stats.length}`} data-r>
            {data.stats.map((s, i) => (
              <div key={i} style={{ "--d": `${i * 110}ms` } as CSSProperties}>
                <dt className="s-display"><CountUp value={s.value} /></dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="sc-bar" data-r>
          {cats.length > 1 ? (
            <div className="sc-filters" role="group" aria-label={L("Filtrer", "Filter")}>
              {["", ...cats].map((c) => (
                <button key={c || "tout"} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cat === c ? "on" : ""}>
                  {c || L("Tout voir", "All")}<sup>{two(count(c))}</sup>
                </button>
              ))}
            </div>
          ) : <span />}
          <div className="sc-nav">
            <span className="sc-pos" aria-live="polite"><b>{two(Math.min(at + 1, shown.length))}</b> / {two(shown.length)}</span>
            <button type="button" onClick={() => go(-1)} aria-label={L("Précédent", "Previous")} disabled={progress <= 0.001}>←</button>
            <button type="button" onClick={() => go(1)} aria-label={L("Suivant", "Next")} disabled={progress >= 0.999}>→</button>
          </div>
        </div>
      </div>

      <div className="sc-stage">
        <div className="sc-track" ref={track} onScroll={onScroll} key={cat}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp}>
          {shown.map(({ it, i }, k) => (
            <Card key={i} it={it} n={i + 1} delay={k} big={k === 0 && shown.length > 2} L={L}
              onOpen={() => { if (!drag.current?.moved) setOpen(i); }} />
          ))}
        </div>
        <div className="sc-cursor" ref={cursor} aria-hidden><span>{L("Voir", "View")}</span></div>
      </div>
      <div className="s-wrap">
        <div className="sc-progress" aria-hidden><i style={{ transform: `scaleX(${Math.max(0.06, progress)})` }} /></div>
      </div>

      {open !== null && items[open] && (
        <Sheet it={items[open]} n={open + 1} total={items.length} homes={homes} brand={brand} phone={phone} email={email} whatsapp={whatsapp} L={L}
          onClose={() => setOpen(null)} onMove={(d) => setOpen((o) => (o === null ? o : (o + d + items.length) % items.length))} />
      )}
    </section>
  );
}

function Card({ it, n, delay, big, L, onOpen }: { it: Item; n: number; delay: number; big: boolean; L: (fr: string, en: string) => string; onOpen: () => void }) {
  const photos = it.photos.filter((p) => /^https?:\/\//.test(p));
  const sold = /vendu|lou[ée]|sold|let\b/i.test(it.tag);
  return (
    <article className={`sc-card${sold ? " is-sold" : ""}${big ? " is-big" : ""}`} style={{ "--d": `${Math.min(delay, 5) * 110}ms` } as CSSProperties}>
      <a href={`#vitrine-${n}`} className="sc-hit" draggable={false} onClick={(e) => { e.preventDefault(); onOpen(); }} aria-label={`${it.title}${it.place ? `, ${it.place}` : ""} : ${L("voir la fiche", "see details")}`}>
        <span className="sc-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[0]} {...responsive(photos[0], "(max-width: 700px) 85vw, 52vw")} alt="" draggable={false} loading={n > 3 ? "lazy" : undefined} referrerPolicy="no-referrer" />
        </span>
        <span className="sc-shade" />
        <span className="sc-top">
          <span className="sc-num">{two(n)}</span>
          {it.cat && <span className="sc-cat">{it.cat}</span>}
        </span>
        <span className="sc-bottom">
          {it.tag && <span className="sc-tag">{it.tag}</span>}
          {it.place && <span className="sc-place">{it.place}</span>}
          <span className="s-display sc-title">{it.title}</span>
          {(it.price || it.area || it.detail) && (
            <span className="sc-meta">
              {it.price && <b>{it.price}</b>}
              {(it.area || it.detail) && <span>{[it.area, it.detail].filter(Boolean).join("  ·  ")}</span>}
            </span>
          )}
        </span>
        <span className="sc-go" aria-hidden><i>↗</i></span>
        {photos.length > 1 && <span className="sc-pics" aria-hidden>{photos.map((_, j) => <i key={j} />)}</span>}
      </a>
    </article>
  );
}

function Sheet({ it, n, total, homes, brand, phone, email, whatsapp, L, onClose, onMove }: {
  it: Item; n: number; total: number; homes: boolean; brand: string; phone?: string; email?: string; whatsapp?: string;
  L: (fr: string, en: string) => string; onClose: () => void; onMove: (d: number) => void;
}) {
  const photos = it.photos.filter((p) => /^https?:\/\//.test(p));
  const strip = useRef<HTMLDivElement>(null);
  const [pic, setPic] = useState(0);
  useEffect(() => { strip.current?.scrollTo({ left: 0 }); setPic(0); }, [it]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") show(pic + 1);
      if (e.key === "ArrowLeft") show(pic - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  function show(k: number) {
    const el = strip.current;
    if (!el) return;
    const i = Math.max(0, Math.min(photos.length - 1, k));
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }
  const about = `« ${it.title}${it.place ? `, ${it.place}` : ""} »`;
  const wa = waNumber(whatsapp);
  const hello = homes ? L(`Bonjour ${brand}, je souhaite visiter ${about}.`, `Hello ${brand}, I'd like to visit ${about}.`) : L(`Bonjour ${brand}, j'ai vu ${about} sur votre site et j'ai un projet similaire.`, `Hello ${brand}, I saw ${about} on your website and I have a similar project.`);
  const tel = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "";
  const main = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(hello)}` : tel || (email ? `mailto:${email}?subject=${encodeURIComponent(it.title)}&body=${encodeURIComponent(hello)}` : "");
  const specs = [
    it.price && { k: homes ? L("Prix", "Price") : L("Budget", "Budget"), v: it.price },
    it.area && { k: L("Surface", "Area"), v: it.area },
    it.detail && { k: homes ? L("Composition", "Layout") : L("Détail", "Details"), v: it.detail },
    it.cat && { k: homes ? L("Type", "Type") : L("Prestation", "Service"), v: it.cat },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <div className="sc-sheet" role="dialog" aria-modal="true" aria-label={it.title} onClick={onClose}>
      <div className="sc-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sc-photos">
          <div className="sc-strip" ref={strip} onScroll={(e) => setPic(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src + i} src={src} {...responsive(src, "(max-width: 900px) 100vw, 62vw")} alt={`${it.title}, ${L("photo", "photo")} ${i + 1}`} referrerPolicy="no-referrer" loading={i ? "lazy" : undefined} />
            ))}
          </div>
          {photos.length > 1 && (
            <>
              <button type="button" className="sc-arrow l" onClick={() => show(pic - 1)} disabled={pic === 0} aria-label={L("Photo précédente", "Previous photo")}>←</button>
              <button type="button" className="sc-arrow r" onClick={() => show(pic + 1)} disabled={pic === photos.length - 1} aria-label={L("Photo suivante", "Next photo")}>→</button>
              <div className="sc-dots" aria-hidden>{photos.map((_, i) => <i key={i} className={i === pic ? "on" : ""} />)}</div>
            </>
          )}
          <span className="sc-count">{two(pic + 1)} — {two(photos.length)}</span>
          <button type="button" onClick={onClose} aria-label={L("Fermer", "Close")} className="sc-x-photo">×</button>
        </div>
        <div className="sc-info">
          <div className="sc-info-top">
            <span className="sc-num">{two(n)} / {two(total)}</span>
            <span className="sc-move">
              <button type="button" onClick={() => onMove(-1)} aria-label={L("Fiche précédente", "Previous")}>←</button>
              <button type="button" onClick={() => onMove(1)} aria-label={L("Fiche suivante", "Next")}>→</button>
              <button type="button" onClick={onClose} aria-label={L("Fermer", "Close")} className="sc-x">×</button>
            </span>
          </div>
          {(it.tag || it.place) && <p className="s-eyebrow">{[it.tag, it.place].filter(Boolean).join(" · ")}</p>}
          <h3 className="s-display sc-sheet-title">{it.title}</h3>
          {homes && it.price && <p className="s-display sc-price">{it.price}</p>}
          {specs.length > 0 && (
            <dl className="sc-specs">
              {specs.filter((s) => !(homes && s.v === it.price)).map((s) => <div key={s.k}><dt>{s.k}</dt><dd>{s.v}</dd></div>)}
            </dl>
          )}
          {it.text && <p className="sc-text">{it.text}</p>}
          <div className="sc-cta">
            {main && <a className="s-btn" href={main} target={main.startsWith("https") ? "_blank" : undefined} rel="noreferrer">{homes ? L("Demander une visite", "Book a viewing") : L("Un projet similaire ? Parlons-en", "A similar project? Let's talk")}</a>}
            {tel && main !== tel && <a className="s-link" href={tel}>{L("Appeler", "Call")}</a>}
            {email && !main.startsWith("mailto") && <a className="s-link" href={`mailto:${email}?subject=${encodeURIComponent(it.title)}&body=${encodeURIComponent(hello)}`}>{L("Écrire", "E-mail")}</a>}
          </div>
        </div>
      </div>
    </div>
  );
}
