"use client";

/** Grand pack « à la quantité » (17/12) : au-delà de 1 000, le commerçant choisit autant de tranches qu'il veut,
    au même prix par tranche (ex. 69 € les 1 000 → 690 € les 10 000 → 6 900 € les 100 000). */
export function QtyStepper({ qty, setQty, unit, label, cents }: { qty: number; setQty: (n: number) => void; unit: number; label: string; cents: number }) {
  const total = ((cents * qty) / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  const btn = "grid h-10 w-10 place-items-center rounded-full border border-line text-xl font-semibold hover:border-ink/40 disabled:opacity-40";
  return (
    <div className="mt-3 rounded-2xl border border-clic/40 bg-clic/5 p-3">
      <p className="text-xs text-muted">Gros commerce ? Prenez-en autant que vous voulez, au même prix par tranche de {unit.toLocaleString("fr-FR")}.</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <button type="button" className={btn} onClick={() => setQty(Math.max(1, qty - 1))} disabled={qty <= 1} aria-label="Moins">−</button>
        <p className="text-center">
          <span className="block font-display text-2xl font-semibold tracking-tight">{(unit * qty).toLocaleString("fr-FR")}</span>
          <span className="block text-[11px] text-muted">{label} · {total} €</span>
        </p>
        <button type="button" className={btn} onClick={() => setQty(Math.min(1000, qty + 1))} aria-label="Plus">+</button>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {[1, 5, 10, 50, 100].map((n) => (
          <button key={n} type="button" onClick={() => setQty(n)}
            className={`rounded-full border px-2.5 py-1 text-[11px] ${qty === n ? "border-clic bg-clic text-onclic" : "border-line hover:border-ink/40"}`}>
            {(unit * n).toLocaleString("fr-FR")}
          </button>
        ))}
      </div>
    </div>
  );
}
