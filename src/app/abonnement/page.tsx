import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ManageButton, PlanPicker, TrialPassButton } from "@/components/BillingButtons";
import { Logo } from "@/components/Logo";
import { PriceCards } from "@/components/PriceCards";
import { billingEnabled, getSubscription, safeReturn } from "@/lib/billing/stripe";
import { createClient } from "@/lib/supabase/server";
import { OPTIONS, PLAN_OF, PLANS } from "@/lib/pricing";

export const metadata: Metadata = { title: "Tarifs · SiteClic", robots: { index: false } };


export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ retour?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const retour = safeReturn((await searchParams).retour);
  const enabled = billingEnabled();
  const sub = enabled ? await getSubscription(user).catch(() => null) : null;

  return (
    <main className="grain min-h-dvh px-5 py-6">
      <header className="mx-auto flex max-w-5xl items-center justify-between">
        <Logo />
        <Link href={retour} className="text-sm text-muted hover:text-ink">← Retour</Link>
      </header>

      <section className="rise mx-auto mt-12 max-w-md pb-16">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-clic">Tarifs</p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {sub?.active ? "Votre site est actif." : "Votre site, en ligne. Toujours à jour."}
        </h1>

        {sub?.active ? (
          <div className="mt-8 rounded-3xl border border-line bg-card p-7">
            <p className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Hébergement actif</p>
            {sub.periodEnd && (
              <p className="mt-2 text-sm text-muted">
                {sub.cancelAtPeriodEnd ? "Se termine le " : "Prochain paiement le "}
                {new Date(sub.periodEnd).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
              </p>
            )}
            {sub.status === "past_due" && (
              <p className="mt-3 text-sm text-amber-300">Le dernier paiement n&apos;est pas passé. Mettez à jour votre carte pour garder votre site en ligne.</p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={retour} className="rounded-full bg-clic px-5 py-3 font-medium text-onclic">Continuer</Link>
              <ManageButton className="rounded-full border border-line px-5 py-3 font-medium hover:border-ink/40" />
            </div>
          </div>
        ) : (
          <>
            <p className="mt-4 text-muted">L&apos;aperçu est gratuit. Vous payez votre site une seule fois, puis une seule formule par mois pour le garder en ligne : l&apos;Hébergement seul, ou Pro ou Premium, hébergement compris.</p>
            <div className="mt-8">
              <PriceCards compact trialPass={enabled} />
            </div>
            <div className="mt-6">
              {enabled ? (
                <PlanPicker retour={retour} />
              ) : (
                <p className="rounded-2xl bg-sand px-4 py-3 text-center text-sm text-muted">Le paiement en ligne ouvre bientôt. En attendant, tout est inclus : écrivez-nous si vous avez besoin de plus.</p>
              )}
            </div>
            <p className="mt-4 text-center text-xs text-muted">Paiement sécurisé par Stripe. Carte bancaire, Apple Pay, Google Pay.</p>
            {enabled && (
              <div className="mt-8 rounded-3xl border border-line bg-card p-6">
                <p className="font-display text-xl font-semibold">Pas encore décidé ?</p>
                <p className="mt-1 mb-4 text-sm text-muted">Essayez d&apos;abord : l&apos;IA crée votre site, et vous le retouchez 3 fois avec elle. Si vous l&apos;adoptez, il reste à vous.</p>
                <TrialPassButton retour="/tableau-de-bord/creer" />
              </div>
            )}
          </>
        )}
        <div className="mt-10 rounded-3xl border border-line bg-card p-6">
          <p className="font-display text-xl font-semibold">Ce que contient chaque formule</p>
          <p className="mt-1 text-sm text-muted">Toutes les options sont comprises dans une formule. Vous les allumez seulement si vous en avez besoin, dans « Modifier moi-même ».</p>
          {PLANS.map((p) => (
            <div key={p.id} className="mt-5">
              <p className="flex items-baseline justify-between gap-3 text-sm font-semibold">
                <span>{p.name}{p.id !== "essentiel" && <span className="font-normal text-muted"> · hébergement compris, tout {p.id === "pro" ? "ce qu'il y a dans Hébergement" : "le Pro"}, plus :</span>}</span>
                <span className="shrink-0 text-clic">{p.month}/mois</span>
              </p>
              <ul className="mt-2 divide-y divide-line text-sm">
                {Object.entries(OPTIONS).filter(([id]) => PLAN_OF[id] === p.id).map(([id, o]) => (
                  <li key={id} className="py-2">{o.name}</li>
                ))}
                {p.id === "essentiel" && <li className="py-2">Décor de fêtes</li>}
                {p.id === "pro" && ["Plan de salle", "Vitrine de réalisations", "Compose ton… (pizza, burger, poké, gâteau, bouquet, coupe)"].map((n) => <li key={n} className="py-2">{n}</li>)}
                {p.id === "premium" && <li className="py-2">Mode cinéma</li>}
              </ul>
            </div>
          ))}
          <p className="mt-6 text-sm font-semibold">À part, seulement si vous l&apos;utilisez</p>
          <ul className="mt-2 divide-y divide-line text-sm">
            {Object.entries(OPTIONS).filter(([id]) => !PLAN_OF[id]).map(([id, o]) => (
              <li key={id} className="flex justify-between gap-3 py-2"><span>{o.name}</span><span className="font-semibold">{o.price}</span></li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
