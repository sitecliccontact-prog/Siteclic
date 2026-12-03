import { ImageResponse } from "next/og";
import { THEMES } from "@/components/site/themes";
import { applyLook } from "@/lib/site/colors";
import { getPublishedSite } from "@/lib/site/published";
import { bookingEnabled } from "@/lib/site/schema";

/* Image affichée quand on partage le lien du site (WhatsApp, Facebook, SMS, Instagram) :
   une vraie carte de visite aux couleurs du commerce, au lieu d'une photo coupée au hasard. Gratuit, sans IA. */

export const alt = "Aperçu du site";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

const FAMILY: Record<string, string> = {
  cormorant: "Cormorant Garamond",
  archivo: "Archivo",
  dmserif: "DM Serif Display",
  playfair: "Playfair Display",
  fraunces: "Fraunces",
  outfit: "Outfit",
};

/** Police du titre, prise chez Google Fonts (seulement les lettres utiles). Rien si le réseau ne répond pas. */
async function font(family: string, weight: number, text: string) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Photo prête pour l'image (JPEG ou PNG seulement, moins de 4 Mo), ou null. */
async function photoData(url: string | undefined) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/image\/(jpeg|jpg|png)/.test(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 4_000_000) return null;
    return `data:${type.split(";")[0]};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) return new ImageResponse(<div style={{ width: "100%", height: "100%", background: "#0b0b0d" }} />, size);
  const c = site.content;
  const theme = THEMES[c.theme] ?? THEMES.bistrot;
  const pal = applyLook(theme.colors, c.look);
  const photo = await photoData((c.photos ?? []).find((u) => /^https?:\/\//.test(u)));
  const key = theme.display.match(/--s-(?:display|body)-(\w+)/)?.[1] ?? "";
  const family = FAMILY[key];
  const name = c.brand.name;
  const tagline = c.brand.tagline;
  const eyebrow = c.hero.eyebrow;
  const cta = c.appointments?.enabled ? "Prendre rendez-vous en ligne" : bookingEnabled(c) ? "Réserver en ligne" : c.contact.phone ? c.contact.phone : "";
  const all = `${name}${tagline}${eyebrow}${cta}0123456789 ·–-'`;
  const [data, body] = await Promise.all([
    family ? font(family, Math.min(700, Math.max(400, theme.displayWeight)), all) : null,
    font("Inter", 500, all),
  ]);
  const display = data ? "Display" : body ? "Body" : "sans-serif";
  const big = name.length > 22 ? 64 : name.length > 14 ? 78 : 92;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: pal.bg, color: pal.ink, fontFamily: body ? "Body" : "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: photo ? 640 : 1200, padding: "64px 64px 56px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 22, letterSpacing: 5, textTransform: "uppercase", color: pal.accent }}>
            <div style={{ width: 36, height: 2, background: pal.accent }} />
            {eyebrow.slice(0, 48)}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: display, fontSize: big, lineHeight: 1.02, letterSpacing: -1, fontWeight: 700 }}>{name}</div>
            {tagline && <div style={{ fontFamily: display, marginTop: 20, fontSize: 34, color: pal.muted, lineHeight: 1.2 }}>{tagline}</div>}
          </div>
          {cta ? (
            <div style={{ display: "flex" }}>
              <div style={{ display: "flex", padding: "16px 30px", borderRadius: 999, background: pal.accent, color: pal.onAccent, fontSize: 26, fontWeight: 600 }}>{cta}</div>
            </div>
          ) : <div style={{ display: "flex" }} />}
        </div>
        {photo && (
          <div style={{ display: "flex", width: 560, height: "100%", position: "relative" }}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <img src={photo} width={560} height={630} style={{ width: 560, height: 630, objectFit: "cover" }} />
            <div style={{ position: "absolute", left: 0, top: 0, width: 140, height: "100%", display: "flex", backgroundImage: `linear-gradient(90deg, ${pal.bg}, ${pal.bg}00)` }} />
          </div>
        )}
      </div>
    ),
    {
      ...size,
      fonts: [
        ...(data ? [{ name: "Display", data, style: "normal" as const }] : []),
        ...(body ? [{ name: "Body", data: body, style: "normal" as const }] : []),
      ],
    },
  );
}
