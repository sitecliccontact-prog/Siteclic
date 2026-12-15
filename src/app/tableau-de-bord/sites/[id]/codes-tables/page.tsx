import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { PrintButton } from "@/app/s/[slug]/cadeau/PrintButton";
import { printSite } from "@/lib/site/print-site";

export const metadata: Metadata = { title: "Codes des tables · SiteClic" };
type Props = { params: Promise<{ id: string }> };

/** Un petit carton par table, avec le code à scanner pour payer l'addition (et laisser un pourboire). 6 cartons par page A4. */
export default async function TableCodesPage({ params }: Props) {
  const { id } = await params;
  const { content: c, theme, colors, base } = await printSite(id);
  const n = c.payTable?.tables ?? 12;
  const bill = c.payTable?.enabled ?? false;
  const tables = bill ? Array.from({ length: n }, (_, k) => String(k + 1)) : [""];
  const codes = base ? await Promise.all(tables.map((t) => QRCode.toString(`${base}/payer${t ? `?table=${t}` : ""}`, { type: "svg", margin: 0, errorCorrectionLevel: "M" }))) : [];
  const style = { "--accent": colors.accent, "--display": theme.display, "--body": theme.body, "--dw": theme.displayWeight, "--dt": theme.displayTracking } as CSSProperties;
  return (
    <main className="min-h-dvh bg-[#0b0b0d] px-4 py-6 text-[#f5f4f0] print:bg-white print:p-0">
      <style>{CSS}</style>
      <div className="mx-auto max-w-[210mm]">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <Link href={`/tableau-de-bord/sites/${id}`} className="text-sm text-white/60">← Retour</Link>
          {codes.length > 0 && <PrintButton label="Imprimer" />}
        </div>
        {!codes.length ? (
          <p className="rounded-2xl border border-white/10 p-6 text-center text-white/70">Les codes apparaissent dès que votre site est en ligne.</p>
        ) : (
          <div className={`tc-sheet ${theme.fontClasses}`} style={style}>
            {tables.map((t, k) => (
              <div key={k} className="tc-card">
                <p className="tc-brand">{c.brand.name}</p>
                <p className="tc-title">{bill ? "Payez l'addition ici" : "Un pourboire pour l'équipe"}</p>
                <div className="tc-qr" dangerouslySetInnerHTML={{ __html: codes[k] }} />
                <p className="tc-hint">Scannez avec l&apos;appareil photo</p>
                {t && <p className="tc-table">Table {t}</p>}
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-center text-xs text-white/50 print:hidden">Découpez les cartons et posez-en un sur chaque table (un porte-carte transparent à 1 € fait très bien l&apos;affaire).</p>
      </div>
    </main>
  );
}

const CSS = `
@page{size:A4;margin:8mm}
@media print{body>*:not(main){display:none!important}html,body{background:#fff!important}}
.tc-sheet{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-family:var(--body),system-ui,sans-serif}
@media print{.tc-sheet{gap:6mm}}
.tc-card{break-inside:avoid;background:#fff;color:#141414;border:1px dashed #c9c6bf;border-radius:10px;padding:16px 14px;text-align:center;display:flex;flex-direction:column;align-items:center}
@media print{.tc-card{height:88mm;justify-content:center}}
.tc-brand{margin:0;font-size:10px;font-weight:700;letter-spacing:.3em;text-transform:uppercase;color:var(--accent)}
.tc-title{margin:8px 0 12px;font-family:var(--display),serif;font-weight:var(--dw);letter-spacing:var(--dt);font-size:20px;line-height:1.1}
.tc-qr{width:118px;height:118px}.tc-qr svg{width:100%;height:100%;display:block}
.tc-hint{margin:10px 0 0;font-size:11px;color:#6b6b6b}
.tc-table{margin:8px 0 0;padding:4px 12px;border-radius:999px;background:#141414;color:#fff;font-size:12px;font-weight:700;letter-spacing:.08em}
`;
