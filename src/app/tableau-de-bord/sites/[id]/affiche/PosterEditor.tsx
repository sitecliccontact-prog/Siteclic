"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import Link from "next/link";

export type PosterIdea = { label: string; kicker: string; title: string; text: string };
type Pal = { bg: string; ink: string; muted: string; accent: string; onAccent: string; line: string };
type Fonts = { display: string; body: string; dw: string; dt: string };

const field = "w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-[15px] text-white outline-none focus:border-white/40";

export function PosterEditor({ id, brand, tagline, address, photo, qr, ideas, pal, fonts, fontClasses }: {
  id: string; brand: string; tagline: string; address: string; photo: string; qr: string; ideas: PosterIdea[]; pal: Pal; fonts: Fonts; fontClasses: string;
}) {
  const [k, setK] = useState(0);
  const [kicker, setKicker] = useState(ideas[0]?.kicker ?? "");
  const [title, setTitle] = useState(ideas[0]?.title ?? "");
  const [text, setText] = useState(ideas[0]?.text ?? "");
  const [format, setFormat] = useState<"a4" | "a5">("a4");
  const [look, setLook] = useState<"site" | "clair" | "photo">(photo ? "photo" : "site");
  const pick = (i: number) => { setK(i); setKicker(ideas[i].kicker); setTitle(ideas[i].title); setText(ideas[i].text); };
  const light = look === "clair";
  const style = {
    "--bg": light ? "#ffffff" : pal.bg, "--ink": light ? "#141414" : look === "photo" ? "#ffffff" : pal.ink,
    "--muted": light ? "#6b6b6b" : look === "photo" ? "rgba(255,255,255,.8)" : pal.muted, "--accent": pal.accent, "--on-accent": pal.onAccent,
    "--display": fonts.display, "--body": fonts.body, "--dw": fonts.dw, "--dt": fonts.dt,
  } as CSSProperties;
  const one = (
    <article className={`poster ${fontClasses} is-${look}`} style={style}>
      {look === "photo" && photo && <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" className="poster-photo" referrerPolicy="no-referrer" />
        <div className="poster-shade" />
      </>}
      <div className="poster-in">
        <p className="poster-brand">{brand}</p>
        <div className="poster-main">
          {kicker && <p className="poster-kicker">{kicker}</p>}
          <h1 className="poster-title">{title || "Votre titre"}</h1>
          {text && <p className="poster-text">{text}</p>}
        </div>
        <div className="poster-foot">
          <div><p className="poster-tagline">{tagline}</p><p>{address}</p></div>
          {qr && <div className="poster-qr"><div dangerouslySetInnerHTML={{ __html: qr }} /><span>Réservez<br />en ligne</span></div>}
        </div>
      </div>
    </article>
  );
  return (
    <main className="min-h-dvh bg-[#0b0b0d] px-4 py-6 text-[#f5f4f0] print:bg-white print:p-0">
      <style>{CSS(format)}</style>
      <div className="mx-auto max-w-[210mm]">
        <div className="mb-4 space-y-3 print:hidden">
          <div className="flex items-center justify-between">
            <Link href={`/tableau-de-bord/sites/${id}`} className="text-sm text-white/60">← Retour</Link>
            <button type="button" onClick={() => window.print()} className="rounded-full bg-[#ff5b1f] px-5 py-2.5 text-sm font-medium text-onclic">Imprimer</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ideas.map((x, i) => <button key={x.label + i} type="button" onClick={() => pick(i)} className={`rounded-full px-3 py-1.5 text-xs ${k === i ? "bg-white text-black" : "border border-white/15 text-white/70"}`}>{x.label}</button>)}
          </div>
          <input value={kicker} onChange={(e) => setKicker(e.target.value)} maxLength={60} placeholder="Petite ligne (date, heure…)" className={field} />
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={70} placeholder="Grand titre" className={field} />
          <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={220} rows={2} placeholder="Texte (facultatif)" className={field} />
          <div className="flex flex-wrap gap-2 text-xs">
            {([["a4", "Affiche A4"], ["a5", "2 flyers A5"]] as const).map(([v, l]) => <button key={v} type="button" onClick={() => setFormat(v)} className={`rounded-full px-3 py-1.5 ${format === v ? "bg-white text-black" : "border border-white/15 text-white/70"}`}>{l}</button>)}
            <span className="mx-1 text-white/30">|</span>
            {([["photo", "Avec photo"], ["site", "Couleurs du site"], ["clair", "Fond blanc"]] as const).filter(([v]) => v !== "photo" || photo).map(([v, l]) => <button key={v} type="button" onClick={() => setLook(v)} className={`rounded-full px-3 py-1.5 ${look === v ? "bg-white text-black" : "border border-white/15 text-white/70"}`}>{l}</button>)}
          </div>
        </div>
        <div className={`sheet is-${format}`}>{format === "a5" ? <>{one}{one}</> : one}</div>
        <p className="mt-4 text-center text-xs text-white/50 print:hidden">Sur téléphone : « Imprimer », puis votre imprimante ou « Enregistrer au format PDF » pour l&apos;imprimeur.</p>
      </div>
    </main>
  );
}

const CSS = (f: "a4" | "a5") => `
@page{size:A4;margin:0}
@media print{body>*:not(main){display:none!important}html,body{background:#fff!important}}
.sheet{display:grid;gap:16px}
@media print{.sheet{gap:0}}
.poster{position:relative;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--body),system-ui,sans-serif;width:100%;aspect-ratio:${f === "a4" ? "210/297" : "210/148.5"};border-radius:4px;box-shadow:0 30px 80px rgba(0,0,0,.45);-webkit-print-color-adjust:exact;print-color-adjust:exact}
@media print{.poster{width:210mm;height:${f === "a4" ? "297mm" : "148.5mm"};aspect-ratio:auto;border-radius:0;box-shadow:none}}
.poster-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.poster-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,.15) 40%,rgba(0,0,0,.75))}
.poster-in{position:relative;height:100%;display:flex;flex-direction:column;padding:${f === "a4" ? "8%" : "5% 7%"};box-sizing:border-box}
.poster-brand{margin:0;font-size:${f === "a4" ? "clamp(11px,2.4vw,15px)" : "clamp(10px,1.8vw,12px)"};font-weight:700;letter-spacing:.32em;text-transform:uppercase}
.poster-main{flex:1;display:flex;flex-direction:column;justify-content:center}
.poster-kicker{margin:0 0 .6em;display:inline-block;align-self:flex-start;padding:.45em 1em;border-radius:999px;background:var(--accent);color:var(--on-accent);font-size:${f === "a4" ? "clamp(11px,2.6vw,16px)" : "clamp(10px,2vw,13px)"};font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.poster-title{margin:0;font-family:var(--display),serif;font-weight:var(--dw);letter-spacing:var(--dt);font-size:${f === "a4" ? "clamp(38px,11vw,84px)" : "clamp(28px,7vw,54px)"};line-height:.98;text-wrap:balance}
.poster-text{margin:.9em 0 0;max-width:30ch;font-size:${f === "a4" ? "clamp(14px,3.2vw,22px)" : "clamp(12px,2.4vw,16px)"};line-height:1.45;color:var(--muted)}
.poster-foot{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;font-size:${f === "a4" ? "clamp(10px,2.2vw,14px)" : "clamp(9px,1.7vw,11px)"};color:var(--muted)}
.poster-foot p{margin:2px 0}
.poster-tagline{font-family:var(--display),serif;font-style:italic;color:var(--ink)}
.poster-qr{display:flex;align-items:center;gap:10px;font-size:.8em;letter-spacing:.14em;text-transform:uppercase;color:var(--ink)}
.poster-qr div{width:${f === "a4" ? "clamp(56px,14vw,96px)" : "clamp(44px,9vw,64px)"};aspect-ratio:1;background:#fff;padding:6px;border-radius:6px;box-sizing:content-box}
.poster-qr svg{width:100%;height:100%;display:block}
`;
