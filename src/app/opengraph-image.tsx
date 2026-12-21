import { ImageResponse } from "next/og";

/* Image affichée quand on partage le lien SiteClic (WhatsApp, Facebook, messages) :
   un vrai site de restaurant sur un téléphone + « Votre site en 5 min, 20 € ». Gratuit, sans IA. */

export const alt = "SiteClic : le site de votre commerce en 5 minutes, 20 €";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ORANGE = "#ff6a1a";

async function font(weight: number, text: string) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Inter+Tight:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image() {
  const all = "SiteClicVotre site en 5 min, 20 €L'élégance d'une agence. La simplicité d'un clic.Bistrot LumenCuisine du marché · BandolRéserver une tableMenu du jourOuvert ce soir 19h – 23hsiteclic.vercel.app·→0123456789CUISINE DU MARCHÉ BANDOL MENU DU JOUR";
  const [bold, medium] = await Promise.all([font(700, all), font(500, all)]);
  const fonts = [
    ...(bold ? [{ name: "Tight", data: bold, weight: 700 as const, style: "normal" as const }] : []),
    ...(medium ? [{ name: "Tight", data: medium, weight: 500 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0b0d", color: "#f4f1ec", fontFamily: fonts.length ? "Tight" : "sans-serif", position: "relative", overflow: "hidden" }}>
        {/* halo orange */}
        <div style={{ position: "absolute", right: -120, top: -140, width: 720, height: 720, borderRadius: 999, display: "flex", backgroundImage: `radial-gradient(circle, ${ORANGE}55 0%, ${ORANGE}00 65%)` }} />

        {/* texte */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 700, padding: "64px 0 60px 72px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: ORANGE, display: "flex", alignItems: "center", justifyContent: "center", color: "#0b0b0d", fontSize: 26 }}><div style={{ width: 16, height: 16, background: "#0b0b0d", transform: "rotate(45deg)", display: "flex" }} /></div>
            SiteClic
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2.5 }}>Votre site</div>
            <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2.5 }}>en 5 min, <span style={{ color: ORANGE, marginLeft: 18 }}>20 €</span></div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 28, fontWeight: 500, color: "#b9b4ac", lineHeight: 1.3 }}>L&apos;élégance d&apos;une agence. La simplicité d&apos;un clic.</div>
          </div>
          <div style={{ display: "flex", fontSize: 22, fontWeight: 500, color: "#8a857e" }}>siteclic.vercel.app</div>
        </div>

        {/* téléphone avec un vrai site */}
        <div style={{ display: "flex", position: "absolute", right: 110, top: 34, width: 300, height: 562, borderRadius: 46, background: "#1b1b1f", padding: 12, boxShadow: "0 30px 80px rgba(0,0,0,.6)", border: "2px solid #2c2c31" }}>
          <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", borderRadius: 36, overflow: "hidden", background: "#f6efe4", color: "#2a1d14" }}>
            {/* photo de plat stylisée */}
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 290, padding: "0 22px 22px", backgroundImage: "linear-gradient(160deg, #6b2f1a 0%, #b5542a 45%, #e0a25a 100%)", color: "#fff8ee", position: "relative" }}>
              <div style={{ position: "absolute", right: 22, top: 22, width: 112, height: 112, borderRadius: 999, background: "#f3e6d0", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 12px 30px rgba(0,0,0,.35)" }}>
                <div style={{ width: 78, height: 78, borderRadius: 999, display: "flex", backgroundImage: "radial-gradient(circle at 40% 40%, #e9b04a 0%, #c0562b 55%, #7c2e17 100%)" }} />
              </div>
              <div style={{ display: "flex", fontSize: 13, letterSpacing: 3, textTransform: "uppercase", opacity: 0.85 }}>Cuisine du marché</div>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 700, letterSpacing: -1, marginTop: 6 }}>Bistrot Lumen</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", padding: 22, gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "center", padding: "14px 0", borderRadius: 999, background: "#2a1d14", color: "#f6efe4", fontSize: 18, fontWeight: 700 }}>Réserver une table</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16, fontWeight: 500 }}>
                <div style={{ width: 10, height: 10, borderRadius: 999, background: "#2f9e5b", display: "flex" }} />
                Ouvert ce soir 19h – 23h
              </div>
              <div style={{ display: "flex", flexDirection: "column", padding: 16, borderRadius: 18, background: "#fffaf2", border: "1px solid #e8dccb", gap: 8 }}>
                <div style={{ display: "flex", fontSize: 13, letterSpacing: 2, textTransform: "uppercase", color: "#b5542a", fontWeight: 700 }}>Menu du jour</div>
                <div style={{ display: "flex", height: 9, width: 200, borderRadius: 9, background: "#e3d6c3" }} />
                <div style={{ display: "flex", height: 9, width: 150, borderRadius: 9, background: "#e3d6c3" }} />
                <div style={{ display: "flex", height: 9, width: 180, borderRadius: 9, background: "#e3d6c3" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
