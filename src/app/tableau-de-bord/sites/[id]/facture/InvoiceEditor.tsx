"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Seller = { name: string; form: string; siret: string; vat: string; address: string; phone: string; email: string };
type Buyer = { company: string; contact: string; siret: string; address: string; email: string };
type Line = { label: string; qty: number; price: string };

const field = "w-full rounded-lg border border-black/10 px-2 py-1.5 text-sm outline-none focus:border-black/40 print:border-0 print:p-0 print:placeholder-shown:hidden";
const eur = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const num = (v: string) => parseFloat(v.replace(",", ".").replace(/[^\d.]/g, "")) || 0;

/** Facture modifiable puis imprimée (ou enregistrée en PDF). Prix saisis TTC ; la TVA est calculée à partir du taux choisi. */
export function InvoiceEditor({ id, seller, buyer: b0, line }: { id: string; seller: Seller; buyer: Buyer; line: { label: string; qty: number } }) {
  const today = new Date();
  const [number, setNumber] = useState(`F-${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}${String(today.getDate()).padStart(2, "0")}-01`);
  const [buyer, setBuyer] = useState(b0);
  const [lines, setLines] = useState<Line[]>([{ label: line.label || "Plateaux repas", qty: line.qty || 1, price: "" }]);
  const [rate, setRate] = useState(10);
  const [paid, setPaid] = useState(false);
  const total = useMemo(() => lines.reduce((s, l) => s + l.qty * num(l.price), 0), [lines]);
  const ht = rate ? total / (1 + rate / 100) : total;
  const set = (k: number, patch: Partial<Line>) => setLines((l) => l.map((x, i) => (i === k ? { ...x, ...patch } : x)));
  const missing = !seller.siret;
  return (
    <main className="min-h-dvh bg-cream px-4 py-6 print:bg-white print:p-0">
      <style>{"@page{size:A4;margin:14mm}@media print{body>*:not(main){display:none!important}html,body{background:#fff!important}}"}</style>
      <div className="mx-auto max-w-[210mm]">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <Link href="/tableau-de-bord/reservations" className="text-sm text-muted">← Réservations</Link>
          <button type="button" onClick={() => window.print()} className="rounded-full bg-[#ff5b1f] px-5 py-2.5 text-sm font-medium text-onclic">Imprimer / PDF</button>
        </div>
        {missing && <p className="mb-3 rounded-xl bg-amber-400/10 px-3 py-2 text-sm text-amber-200 print:hidden">Votre SIRET manque : remplissez la carte « Mentions légales » de votre site (<Link href={`/tableau-de-bord/sites/${id}`} className="underline">ici</Link>), il s&apos;ajoutera tout seul.</p>}
        <article className="rounded bg-white p-8 text-[#141414] shadow-2xl print:rounded-none print:p-0 print:shadow-none">
          <div className="flex flex-wrap justify-between gap-6">
            <div className="text-sm leading-relaxed">
              <p className="text-lg font-bold">{seller.name}</p>
              {seller.form && <p>{seller.form}</p>}
              <p>{seller.address}</p>
              {seller.phone && <p>{seller.phone}</p>}
              {seller.email && <p>{seller.email}</p>}
              {seller.siret && <p>SIRET {seller.siret}</p>}
              {seller.vat && <p>TVA {seller.vat}</p>}
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold tracking-tight">Facture</p>
              <input value={number} onChange={(e) => setNumber(e.target.value)} className={`${field} mt-1 text-right`} aria-label="Numéro" />
              <p className="mt-1 text-sm">Date : {today.toLocaleDateString("fr-FR")}</p>
            </div>
          </div>
          <div className="mt-8 rounded-lg bg-black/[.03] p-4 text-sm print:bg-transparent print:p-0">
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-black/65">Client</p>
            <input value={buyer.company} onChange={(e) => setBuyer({ ...buyer, company: e.target.value })} placeholder="Entreprise" className={`${field} font-semibold`} />
            <input value={buyer.contact} onChange={(e) => setBuyer({ ...buyer, contact: e.target.value })} placeholder="À l'attention de" className={field} />
            <input value={buyer.address} onChange={(e) => setBuyer({ ...buyer, address: e.target.value })} placeholder="Adresse" className={field} />
            <input value={buyer.siret} onChange={(e) => setBuyer({ ...buyer, siret: e.target.value })} placeholder="SIRET du client (facultatif)" className={field} />
          </div>
          <table className="mt-8 w-full text-sm">
            <thead><tr className="border-b border-black/20 text-left text-xs uppercase tracking-widest text-black/65"><th className="py-2">Désignation</th><th className="w-16 py-2 text-right">Qté</th><th className="w-28 py-2 text-right">Prix TTC</th><th className="w-28 py-2 text-right">Total</th>{lines.length > 1 && <th className="w-9 print:hidden"><span className="sr-only">Retirer</span></th>}</tr></thead>
            <tbody>
              {lines.map((l, k) => (
                <tr key={k} className="border-b border-black/10">
                  <td className="py-1.5 pr-2"><input value={l.label} onChange={(e) => set(k, { label: e.target.value })} className={field} /></td>
                  <td className="py-1.5"><input type="number" min={1} value={l.qty} onChange={(e) => set(k, { qty: Math.max(1, Number(e.target.value) || 1) })} className={`${field} text-right`} /></td>
                  <td className="py-1.5"><input inputMode="decimal" value={l.price} onChange={(e) => set(k, { price: e.target.value })} placeholder="0,00" className={`${field} text-right`} /></td>
                  <td className="py-1.5 text-right font-medium">{eur(l.qty * num(l.price))}</td>
                  {lines.length > 1 && <td className="w-9 py-1.5 text-right print:hidden"><button type="button" aria-label={`Retirer la ligne ${l.label || k + 1}`} onClick={() => setLines((x) => x.filter((_, i) => i !== k))} className="px-2 py-1 text-black/60">✕</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" onClick={() => setLines((l) => [...l, { label: "", qty: 1, price: "" }])} className="mt-2 text-sm text-black/65 underline print:hidden">+ Une ligne</button>
          <div className="mt-6 ml-auto w-64 space-y-1 text-sm">
            <div className="flex justify-between print:hidden"><span>TVA</span>
              <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className="rounded border border-black/10 px-1"><option value={0}>Non applicable</option><option value={5.5}>5,5 %</option><option value={10}>10 %</option><option value={20}>20 %</option></select>
            </div>
            <div className="flex justify-between"><span>Total HT</span><span>{eur(ht)}</span></div>
            {rate > 0 && <div className="flex justify-between"><span>TVA {String(rate).replace(".", ",")} %</span><span>{eur(total - ht)}</span></div>}
            <div className="flex justify-between border-t border-black/20 pt-1 text-base font-bold"><span>Total TTC</span><span>{eur(total)}</span></div>
          </div>
          <div className="mt-10 space-y-1 text-xs text-black/60">
            {rate === 0 && <p>TVA non applicable, article 293 B du Code général des impôts.</p>}
            <label className="flex items-center gap-2 print:hidden"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} /> Déjà payée</label>
            <p>{paid ? `Facture acquittée le ${today.toLocaleDateString("fr-FR")}.` : "Paiement à réception. En cas de retard : pénalités au taux légal et indemnité forfaitaire de 40 € pour frais de recouvrement."}</p>
          </div>
        </article>
      </div>
    </main>
  );
}
