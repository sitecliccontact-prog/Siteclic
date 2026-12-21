import { AI_FREE, AI_PLANS, APART, EDIT_PACKS, HOSTING, monthsFree, OFFERS, PLANS, TRIAL_PASS } from "@/lib/pricing";
import { FREE_EDITS, FREE_SITES } from "@/lib/site/limits";

/** 1. Le site (paiement unique, avec ses modifications IA), 2. UNE formule : Hébergement seul, ou Pro / Premium hébergement compris, puis ce qui reste à part. Utilisé sur l'accueil et la page des tarifs. */
export function PriceCards({ compact, trialPass }: { compact?: boolean; trialPass?: boolean }) {
  const hosting = PLANS[0];
  const formulas = PLANS.slice(1);
  const check = (f: string) => (
    <li key={f} className="flex gap-3 text-[15px]">
      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-clic/15 text-[11px] text-clic">✓</span>
      {f}
    </li>
  );
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">1 · Votre site, payé une seule fois</p>
      <div className={`mt-4 grid gap-4 ${compact ? "" : "md:grid-cols-2"}`}>
        {OFFERS.map((o) => (
          <div key={o.id}
            className={`rounded-[2rem] border p-7 sm:p-8 ${o.highlight
              ? "border-clic/60 bg-card shadow-[0_40px_80px_-40px_rgba(255,91,31,.45)]"
              : "border-line bg-card"}`}>
            {o.highlight && (
              <span className="mb-4 inline-block rounded-full bg-clic px-3 py-1 text-xs font-medium text-white">Le plus avantageux</span>
            )}
            <p className="font-medium">{o.name}</p>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-6xl font-semibold tracking-tight">{o.price}</span>
              <span className="text-muted">{o.unit}</span>
            </p>
            {o.note && <p className="mt-1 text-sm font-medium text-clic">{o.note}</p>}
            <p className="mt-5 flex items-baseline gap-2 rounded-2xl bg-clic/10 px-4 py-3">
              <span className="font-display text-3xl font-semibold tracking-tight text-clic">{o.edits}</span>
              <span className="text-[15px] font-medium">modifications par l&apos;IA comprises</span>
            </p>
            <ul className="mt-5 space-y-3">{o.features.map(check)}</ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        {trialPass
          ? <>Pour essayer d&apos;abord : <strong className="text-ink">{TRIAL_PASS.price}</strong>, {TRIAL_PASS.sites} site créé par l&apos;IA + {TRIAL_PASS.edits} modifications par l&apos;IA.</>
          : <>Pour essayer : gratuit, {FREE_SITES} sites créés par l&apos;IA + {FREE_EDITS} modifications par l&apos;IA (aperçu seulement).</>}
      </p>

      <div className="mt-6 rounded-[2rem] border border-line bg-card/60 p-6 sm:p-7">
        <p className="font-medium">Plus de modifications par l&apos;IA ? Rechargez quand vous voulez.</p>
        <p className="mt-1 text-sm text-muted">Paiement unique, elles ne périment jamais. Plus le pack est grand, moins c&apos;est cher. Les modifications faites vous-même restent illimitées.</p>
        <div className={`mt-5 grid grid-cols-2 gap-3 ${compact ? "" : "sm:grid-cols-5"}`}>
          {EDIT_PACKS.map((p, i) => (
            <div key={p.id} className={`relative rounded-2xl border bg-card p-4 ${p.highlight ? "border-clic/60" : "border-line"} ${i === EDIT_PACKS.length - 1 ? (compact ? "col-span-2" : "col-span-2 sm:col-span-1") : ""}`}>
              {p.highlight && <span className="absolute -top-2.5 right-3 rounded-full bg-clic px-2 py-0.5 text-[10px] font-semibold text-white">Le plus pris</span>}
              <p className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-semibold tracking-tight">{p.edits.toLocaleString("fr-FR")}</span>
                <span className="text-xs text-muted">modifs</span>
              </p>
              <p className="mt-1 font-display text-xl font-semibold text-clic">{p.price}</p>
              <p className="text-[11px] text-muted">{p.note}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-12">
        <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">2 · Pour le garder en ligne : une seule formule</p>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Vous n&apos;en prenez qu&apos;une. Pro et Premium comprennent déjà l&apos;hébergement : rien à ajouter.
          Sans engagement, vous changez quand vous voulez. Pro et Premium à l&apos;année : {monthsFree(PLANS[1])} mois offerts.
        </p>

        <div className="mt-5 rounded-[2rem] border border-line bg-card p-7">
          <div className={`flex flex-wrap items-end justify-between gap-4 ${compact ? "" : "md:flex-nowrap"}`}>
            <div>
              <p className="font-medium">{hosting.name}</p>
              <p className="mt-1 text-sm text-muted">{hosting.tagline}</p>
            </div>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-5xl font-semibold tracking-tight">{hosting.month}</span>
              <span className="text-muted">/ mois</span>
              <span className="w-full text-sm font-medium text-clic">ou {hosting.year} par an</span>
            </p>
          </div>
          <ul className={`mt-6 grid gap-3 ${compact ? "" : "md:grid-cols-2"}`}>{hosting.features.map(check)}</ul>
          <p className="mt-5 text-xs leading-relaxed text-muted">Vous préférez héberger le site vous-même ? {HOSTING.selfYear} / an.</p>
        </div>

        <p className="mt-6 text-center text-sm font-medium text-muted">ou, avec plus d&apos;outils, hébergement compris</p>

        <div className={`mt-4 grid gap-4 ${compact ? "" : "md:grid-cols-2"}`}>
          {formulas.map((p) => (
            <div key={p.id}
              className={`flex flex-col rounded-[2rem] border p-7 ${p.highlight
                ? "border-clic/60 bg-card shadow-[0_40px_80px_-40px_rgba(255,91,31,.45)]"
                : "border-line bg-card"}`}>
              <div className="mb-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-clic/60 px-3 py-1 text-xs font-semibold text-clic">✓ {p.included}</span>
                {p.highlight && <span className="rounded-full bg-clic px-3 py-1 text-xs font-medium text-white">Le plus choisi</span>}
              </div>
              <p className="font-medium">{p.name}</p>
              <p className="mt-1 text-sm text-muted">{p.tagline}</p>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-5xl font-semibold tracking-tight">{p.month}</span>
                <span className="text-muted">/ mois</span>
              </p>
              <p className="mt-1 text-sm font-medium text-clic">ou {p.year} par an</p>
              <ul className="mt-6 space-y-3">{p.features.map(check)}</ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-[2rem] border border-line bg-card/60 p-7 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">À part, seulement si vous l&apos;utilisez</p>
        <p className="mt-2 font-medium">Assistant IA de réservation</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Vos clients réservent en parlant à un assistant qui connaît votre carte, vos horaires et vos tables, de jour comme de nuit.
          Vous payez seulement les conversations, par pack, sans abonnement. Plus le pack est grand, moins c&apos;est cher.
          Sans l&apos;option, la réservation par formulaire et plan de salle reste incluse.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AI_PLANS.map((p) => (
            <div key={p.id} className={`rounded-2xl border bg-card p-5 ${p.highlight ? "border-clic/60" : "border-line"}`}>
              <p className="font-medium">{p.name}</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-tight">{p.price}</p>
              <p className="mt-1 text-sm text-muted">{p.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">{AI_FREE} conversations offertes pour essayer. Les conversations ne périment pas. Plus de conversations ? Le formulaire de réservation prend le relais automatiquement, sans frais en plus.</p>
        <ul className="mt-6 divide-y divide-line border-t border-line text-sm">
          {APART.slice(1).map((a) => (
            <li key={a.name} className="flex justify-between gap-4 py-3"><span>{a.name}</span><span className="max-w-[45%] text-right text-muted">{a.price}</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Accueil (jury n°8, 17/12) : UN prix en gros, 3 formules courtes, un exemple concret pour un restaurant,
    et tout le détail (packs, options) derrière « Voir tous les prix ». */
export function SimplePricing({ trialPass }: { trialPass?: boolean }) {
  const site = OFFERS[0];
  const [hosting, pro] = PLANS;
  return (
    <div>
      <div className="rounded-[2rem] border border-clic/50 bg-card p-7 text-center shadow-[0_40px_80px_-40px_rgba(255,91,31,.45)] sm:p-10">
        <p className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          <span className="whitespace-nowrap">{site.price}</span> pour créer votre site,<br className="hidden sm:block" /> puis <span className="whitespace-nowrap">{hosting.month}</span> par mois.
        </p>
        <p className="mx-auto mt-4 max-w-md text-muted">
          Gratuit pour essayer : vous créez et regardez votre site sans payer. Sans engagement.
          {trialPass ? <> Ou un essai complet pour {TRIAL_PASS.price}.</> : null}
        </p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.id} className={`flex flex-col rounded-[2rem] border bg-card p-6 ${p.highlight ? "border-clic/60" : "border-line"}`}>
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">{p.name}</p>
              {p.highlight && <span className="rounded-full bg-clic px-3 py-1 text-xs font-medium text-white">Le plus choisi</span>}
            </div>
            <p className="mt-3 flex items-baseline gap-x-2">
              <span className="font-display text-4xl font-semibold tracking-tight">{p.month}</span>
              <span className="text-muted">/ mois</span>
            </p>
            <p className="mt-2 text-sm text-muted">{p.tagline}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {p.features.slice(p.id === "essentiel" ? 0 : 1, p.id === "essentiel" ? 3 : 4).map((f) => (
                <li key={f} className="flex gap-2"><span className="text-clic">✓</span>{f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-[2rem] border border-line bg-card/60 p-6 sm:p-7">
        <p className="text-xs font-medium uppercase tracking-[.2em] text-clic">Exemple : un restaurant</p>
        <p className="mt-2 text-[15px] leading-relaxed">
          Site {site.price} une fois + formule {pro.name} {pro.month} par mois : réservations en ligne, plan de salle, menu du jour, avis et horaires.
          L&apos;assistant IA qui prend les réservations à toute heure est en plus, seulement si vous le voulez : packs dès {AI_PLANS[0].price}, sans abonnement.
        </p>
      </div>

      <details className="group mt-6">
        <summary className="mx-auto block w-fit cursor-pointer list-none rounded-full border border-line px-6 py-3 text-sm font-medium hover:border-ink/40">
          <span className="group-open:hidden">Voir tous les prix et options</span>
          <span className="hidden group-open:inline">Masquer le détail</span>
        </summary>
        <div className="mt-8">
          <PriceCards trialPass={trialPass} />
        </div>
      </details>
    </div>
  );
}
