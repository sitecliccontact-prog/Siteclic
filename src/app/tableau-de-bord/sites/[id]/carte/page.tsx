import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { PrintButton } from "@/app/s/[slug]/cadeau/PrintButton";
import { THEMES } from "@/components/site/themes";
import { applyLook, ensureContrast } from "@/lib/site/colors";
import { SAMPLE_SITES } from "@/lib/site/samples";
import { ALLERGENS, parseStoredContent, type SiteContent } from "@/lib/site/schema";
import { publicPath } from "@/lib/site/slug";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Carte à imprimer · SiteClic" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ fond?: string }> };

/** Carte (menu, prestations, tarifs) mise en page au format A4, aux couleurs du site, prête à imprimer ou à enregistrer en PDF.
    Toujours à jour : elle reprend la carte du site. Gratuit, sans IA. */
export default async function PrintMenuPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { fond } = await searchParams;
  let content: SiteContent;
  let slug: string | null = null;
  let online = false;
  if (id.startsWith("exemple-") && process.env.NODE_ENV !== "production") {
    const sample = SAMPLE_SITES[id.replace("exemple-", "")];
    if (!sample) notFound();
    content = sample;
    slug = id;
    online = true;
  } else {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/connexion");
    const { data } = await supabase.from("sites").select("content, slug, status").eq("id", id).maybeSingle();
    const parsed = parseStoredContent(data?.content);
    if (!data || !parsed) notFound();
    content = parsed;
    slug = data.slug;
    online = data.status === "en_ligne";
  }

  const theme = THEMES[content.theme] ?? THEMES.bistrot;
  const site = applyLook(theme.colors, content.look);
  // « Clair » : fond blanc, économise l'encre. « Site » : les couleurs exactes du site.
  const light = fond !== "site";
  const pal = light
    ? { bg: "#ffffff", ink: "#141414", muted: "#6b6b6b", line: "#e4e2dc", accent: ensureContrast(site.accent, "#ffffff", 3) }
    : { bg: site.bg, ink: site.ink, muted: site.muted, line: site.line, accent: site.accent };

  const cats = content.offer.categories.filter((c) => c.items.length);
  const allergens = content.allergens ?? {};
  const used = new Set<number>();
  const codesOf = (name: string) => (allergens[name] ?? []).map((a) => ALLERGENS.indexOf(a as (typeof ALLERGENS)[number]) + 1).filter((n) => n > 0).sort((a, b) => a - b);
  cats.forEach((c) => c.items.forEach((it) => codesOf(it.name).forEach((n) => used.add(n))));

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "siteclic.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const url = online && slug ? `${proto}://${host}${publicPath(slug)}` : "";
  const qr = url ? await QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: pal.ink, light: "#00000000" } }) : "";
  const many = cats.reduce((n, c) => n + c.items.length, 0) > 14;

  const style = {
    "--bg": pal.bg, "--ink": pal.ink, "--muted": pal.muted, "--line": pal.line, "--accent": pal.accent,
    "--display": theme.display, "--body": theme.body, "--dw": theme.displayWeight, "--dt": theme.displayTracking,
  } as CSSProperties;

  return (
    <main className="min-h-dvh bg-[#0b0b0d] px-4 py-6 text-[#f5f4f0] print:bg-white print:p-0">
      <style>{CSS}</style>
      <div className="mx-auto max-w-[210mm]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href={`/tableau-de-bord/sites/${id}`} className="text-sm text-white/60">← Retour</Link>
          <div className="flex items-center gap-2">
            <div className="flex rounded-full border border-white/15 p-1 text-xs">
              <Link href="?fond=clair" className={`whitespace-nowrap rounded-full px-3 py-1.5 ${light ? "bg-white text-black" : "text-white/70"}`}>Fond blanc</Link>
              <Link href="?fond=site" className={`whitespace-nowrap rounded-full px-3 py-1.5 ${!light ? "bg-white text-black" : "text-white/70"}`}>Couleurs du site</Link>
            </div>
            {cats.length > 0 && <PrintButton label="Imprimer" />}
          </div>
        </div>

        {cats.length === 0 ? (
          <p className="rounded-2xl border border-white/10 p-6 text-center text-white/70">Votre site n&apos;a pas encore de carte ni de tarifs. Ajoutez-les dans l&apos;éditeur, puis revenez ici.</p>
        ) : (
          <article className={`carte ${theme.fontClasses} ${many ? "is-dense" : ""}`} style={style}>
            <header className="carte-head">
              <p className="carte-eyebrow">{content.offer.title}</p>
              <h1 className="carte-name">{content.brand.name}</h1>
              {content.brand.tagline && <p className="carte-tagline">{content.brand.tagline}</p>}
              <span className="carte-rule" aria-hidden><i /><b /><i /></span>
            </header>

            {content.offer.intro && <p className="carte-intro">{content.offer.intro}</p>}

            <div className="carte-cols">
              {cats.map((cat, ci) => (
                <section key={ci} className="carte-cat">
                  <h2>{cat.name}</h2>
                  <ul>
                    {cat.items.map((it, ii) => {
                      const codes = codesOf(it.name);
                      return (
                        <li key={ii}>
                          <p className="carte-line">
                            <span className="carte-item">{it.name}{codes.length > 0 && <sup>{codes.join(" ")}</sup>}</span>
                            <span className="carte-dots" aria-hidden />
                            {it.price && <span className="carte-price">{it.price}</span>}
                          </p>
                          {it.description && <p className="carte-desc">{it.description}</p>}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>

            <footer className="carte-foot">
              {used.size > 0 && (
                <p className="carte-allergens">
                  <b>Allergènes</b>{" "}
                  {[...used].sort((a, b) => a - b).map((n) => `${n}. ${ALLERGENS[n - 1]}`).join(" · ")}
                                  </p>
              )}
              <div className="carte-foot-row">
                <div>
                  {content.contact.address && <p>{content.contact.address}</p>}
                  {content.contact.phone && <p>{content.contact.phone}</p>}
                </div>
                {qr && (
                  <div className="carte-qr">
                    <div dangerouslySetInnerHTML={{ __html: qr }} />
                    <span>Notre carte<br />en ligne</span>
                  </div>
                )}
              </div>
            </footer>
          </article>
        )}

        <p className="mt-4 text-center text-xs leading-relaxed text-white/50 print:hidden">
          Sur téléphone : « Imprimer », puis choisissez votre imprimante ou « Enregistrer au format PDF » pour l&apos;envoyer chez l&apos;imprimeur.
          La carte reprend toujours celle de votre site : changez un prix dans l&apos;éditeur, elle est à jour.
        </p>
      </div>
    </main>
  );
}

const CSS = `
@page{size:A4;margin:0}
@media print{body>*:not(main){display:none!important}html,body{background:#fff!important}}
.carte{background:var(--bg);color:var(--ink);font-family:var(--body),system-ui,sans-serif;width:100%;min-height:calc(min(100vw - 32px, 210mm) * 1.414);padding:clamp(28px,7vw,18mm) clamp(22px,6vw,16mm);display:flex;flex-direction:column;box-shadow:0 30px 80px rgba(0,0,0,.45);border-radius:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
@media print{.carte{width:210mm;min-height:297mm;box-shadow:none;border-radius:0;padding:18mm 16mm}}
.carte-head{text-align:center}
.carte-eyebrow{margin:0;font-size:10px;font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:var(--accent)}
.carte-name{margin:10px 0 0;font-family:var(--display),serif;font-weight:var(--dw);letter-spacing:var(--dt);font-size:clamp(30px,8vw,46px);line-height:1.02}
.carte-tagline{margin:8px 0 0;font-family:var(--display),serif;font-style:italic;font-size:clamp(14px,3.6vw,17px);color:var(--muted)}
.carte-rule{display:flex;align-items:center;justify-content:center;gap:10px;margin:18px auto 0}
.carte-rule i{display:block;width:42px;height:1px;background:var(--accent);opacity:.7}
.carte-rule b{display:block;width:6px;height:6px;transform:rotate(45deg);border:1px solid var(--accent)}
.carte-intro{margin:18px auto 0;max-width:46ch;text-align:center;font-size:13px;line-height:1.6;color:var(--muted)}
.carte-cols{margin-top:clamp(22px,5vw,34px);flex:1;columns:1;column-gap:14mm}
@media (min-width:640px){.carte-cols{columns:2}}
@media print{.carte-cols{columns:2}}
.carte-cat{break-inside:avoid;margin-bottom:24px}
.carte-cat h2{margin:0 0 10px;font-family:var(--display),serif;font-weight:var(--dw);letter-spacing:var(--dt);font-size:20px;color:var(--accent);padding-bottom:6px;border-bottom:1px solid var(--line)}
.carte-cat ul{list-style:none;margin:0;padding:0}
.carte-cat li{break-inside:avoid;margin:0 0 10px}
.carte-line{display:flex;align-items:baseline;gap:6px;margin:0;font-size:14px;font-weight:600;line-height:1.35}
.carte-item sup{margin-left:3px;font-size:9px;font-weight:500;color:var(--muted)}
.carte-dots{flex:1;min-width:12px;border-bottom:1px dotted color-mix(in srgb,var(--ink) 35%,transparent);transform:translateY(-4px)}
.carte-price{font-variant-numeric:tabular-nums;white-space:nowrap}
.carte-desc{margin:2px 0 0;font-size:12px;line-height:1.45;color:var(--muted);font-style:italic}
.carte.is-dense .carte-line{font-size:13px}.carte.is-dense .carte-cat li{margin-bottom:7px}.carte.is-dense .carte-desc{font-size:11px}
.carte-foot{margin-top:18px;padding-top:14px;border-top:1px solid var(--line);font-size:11px;color:var(--muted)}
.carte-allergens{margin:0 0 10px;line-height:1.5}
.carte-allergens b{color:var(--ink);font-weight:600}
.carte-foot-row{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
.carte-foot-row p{margin:0;line-height:1.5}
.carte-qr{display:flex;align-items:center;gap:8px;text-align:left;font-size:9px;letter-spacing:.14em;text-transform:uppercase}
.carte-qr div{width:58px;height:58px}.carte-qr svg{width:100%;height:100%}
`;
