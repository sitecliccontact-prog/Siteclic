/** La page de la boulangerie fictive, en petit : en vrai, ou en plan (des blocs vides, avant que l'IA la remplisse). */
export function MiniSite({ plan = false }: { plan?: boolean }) {
  const rows = [["Baguette tradition", "1,30 €"], ["Croissant pur beurre", "1,40 €"], ["Fougasse aux olives", "4,50 €"]];
  if (plan) return (
    <div className="mini mini-plan" aria-hidden="true">
      <div className="mini-photo"><i style={{ width: "42%" }} /><b><i style={{ width: "88%", height: 22 }} /><i style={{ width: "58%", height: 22 }} /></b></div>
      <div className="mini-rows">{rows.map(([n], i) => <p key={n}><i style={{ width: `${48 - i * 6}%` }} /><i style={{ width: "15%" }} /></p>)}</div>
      <span className="mini-btn" />
    </div>
  );
  return (
    <div className="mini">
      <div className="mini-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/captures/pains.webp" alt="" loading="lazy" width={900} height={783} />
        <span>Maison Avelline</span>
        <strong>Le four s’allume à 4 heures</strong>
      </div>
      <div className="mini-rows">{rows.map(([n, p]) => <p key={n}><span>{n}</span><b>{p}</b></p>)}</div>
      <span className="mini-btn">Commander pour demain</span>
    </div>
  );
}
