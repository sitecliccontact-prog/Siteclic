"use client";

import { useEffect, useState } from "react";

export type Slide = { kicker: string; title: string; lines: string[] };

/** Diaporama plein écran pour la télé de la boutique : une info toutes les 10 secondes. */
export function Slides({ slides, brand, qr, photo, colors: c, display }: {
  slides: Slide[]; brand: string; qr: string; photo: string; colors: { bg: string; ink: string; accent: string; muted: string }; display: string;
}) {
  const [k, setK] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setK((x) => (x + 1) % slides.length), 10000);
    return () => clearInterval(t);
  }, [slides.length]);
  const s = slides[k];
  return (
    <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: photo ? "1.1fr 1fr" : "1fr" }}>
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      )}
      <div style={{ background: c.bg, padding: "6vh 5vw", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <p style={{ fontFamily: `${display}, serif`, fontSize: "3vh", margin: 0, color: c.muted }}>{brand}</p>
        <div key={k} style={{ animation: "sc-in .8s ease both" }}>
          <p style={{ textTransform: "uppercase", letterSpacing: ".2em", fontSize: "2.2vh", color: c.accent, margin: 0 }}>{s.kicker}</p>
          <h1 style={{ fontFamily: `${display}, serif`, fontSize: "7.5vh", lineHeight: 1.05, margin: "2vh 0 3vh" }}>{s.title}</h1>
          {s.lines.map((l, i) => <p key={i} style={{ fontSize: "3.2vh", margin: "1.2vh 0", lineHeight: 1.3 }}>{l}</p>)}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "2vw" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" style={{ width: "14vh", height: "14vh" }} />
          <p style={{ fontSize: "2.2vh", color: c.muted, margin: 0 }}>Scannez pour réserver,<br />voir la carte ou commander.</p>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            {slides.map((_, i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 99, background: i === k ? c.accent : c.muted, opacity: i === k ? 1 : 0.35 }} />)}
          </div>
        </div>
      </div>
      <style>{`@keyframes sc-in{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
