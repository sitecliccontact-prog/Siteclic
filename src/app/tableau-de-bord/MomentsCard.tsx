import Link from "next/link";
import { daysUntil, upcomingMoments } from "@/lib/site/moments";

/* « À préparer » : les prochaines fêtes qui font vendre (Noël, Saint-Valentin, fête des mères…),
   avec une idée concrète et l'outil SiteClic à utiliser. Calculé sur place : gratuit, sans IA. */
export function MomentsCard({ sites }: { sites: { id: string; name: string }[] }) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
  const moments = upcomingMoments(today);
  if (!moments.length) return null;
  return (
    <div className="mt-6 rounded-3xl border border-line bg-card/80 p-5 backdrop-blur">
      <h2 className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-clic" /> À préparer
      </h2>
      <ul className="mt-4 space-y-4">
        {moments.map((m) => {
          const d = daysUntil(today, m.date);
          return (
            <li key={m.date + m.title} className="flex gap-4">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-clic/10 text-center leading-none text-clic">
                {d === 0 ? <span className="text-xs font-semibold">Auj.</span> : (
                  <span><b className="block font-display text-xl">{d}</b><span className="text-[10px] uppercase tracking-wider">jour{d > 1 ? "s" : ""}</span></span>
                )}
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold leading-tight">{m.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink/75">{m.idea}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.actions.map((a) => (
                    <span key={a} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted">{a}</span>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        {sites.slice(0, 6).map((s) => (
          <Link key={s.id} href={`/tableau-de-bord/sites/${s.id}?onglet=main`} className="inline-flex max-w-full rounded-full bg-clic px-4 py-2 text-sm font-medium text-onclic">
            <span className="truncate">Préparer {sites.length > 1 ? s.name : "mon site"} →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
