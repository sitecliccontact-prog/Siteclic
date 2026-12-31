import type { Metadata } from "next";
import Link from "next/link";
import { CreateLink, Footer, Questions } from "@/components/home/parts";
import { HowItWorksVideo } from "@/components/HowItWorksVideo";
import { Logo } from "@/components/Logo";
import { PriceCards } from "@/components/PriceCards";
import { billingEnabled } from "@/lib/billing/stripe";
import { FAQ } from "@/lib/faq";
import { OFFERS, PLANS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: { absolute: "Tarifs et questions fréquentes | SiteClic" },
  description: `Tous les prix de SiteClic : ${OFFERS[0].price} pour créer votre site, puis une formule dès ${PLANS[0].month} par mois, sans engagement. Et les réponses à vos questions.`,
  alternates: { canonical: "/tarifs" },
};

/* Tout le détail que l'accueil ne montre plus : chaque prix, chaque question, la vidéo et la marque. */
export default function PricesPage() {
  return (
    <main className="overflow-x-clip">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-cream">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
          <Logo />
          <div className="flex items-center gap-2">
            <Link href="/" className="hidden rounded-full px-4 py-2.5 text-sm font-medium hover:bg-sand sm:block">Accueil</Link>
            <Link href="/inscription" className="press whitespace-nowrap rounded-full bg-clic px-4 py-2.5 text-sm font-semibold text-onclic hover:bg-clic-dark">Créer mon site</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 md:pb-24 md:pt-16">
        <h1 className="font-display text-5xl font-bold leading-none tracking-[-.035em] md:text-7xl">Tous les prix.</h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/80">Vous ne payez que le jour où vous mettez votre site en ligne.</p>
        <p className="mt-2"><a href="#questions" className="inline-block py-3 font-medium underline decoration-clic decoration-2 underline-offset-4">Aller aux questions</a></p>
        <div className="mt-8"><PriceCards trialPass={billingEnabled()} /></div>
      </section>

      <section id="questions" className="scroll-mt-16 border-t border-line bg-sand">
        <div className="mx-auto max-w-3xl px-5 py-16 md:py-24">
          <h2 className="font-display text-4xl font-bold tracking-[-.035em] md:text-6xl">Toutes les questions.</h2>
          <div className="mt-6"><Questions items={FAQ} /></div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
        <h2 className="font-display text-4xl font-bold tracking-[-.035em] md:text-6xl">SiteClic en une minute.</h2>
        <HowItWorksVideo />
      </section>

      <About />

      <div className="mx-auto max-w-6xl px-5 py-14"><CreateLink className="py-4 md:w-fit md:px-10" /></div>
      <Footer />
    </main>
  );
}

/* ---------- Qui sommes-nous (la marque, sans personne présentée) ---------- */
function About() {
  const promises = [
    ["Votre site vous appartient", "Vous pouvez le télécharger à tout moment, même si vous arrêtez SiteClic."],
    ["Sans engagement", "Vous arrêtez ou changez de formule quand vous voulez, en un clic."],
    ["Des prix clairs", "Ce que vous voyez est ce que vous payez. Aucun frais caché."],
    ["Toujours joignables", "Un souci ? Écrivez-nous, on vous répond rapidement."],
  ];
  return (
    <section id="qui-sommes-nous" className="scroll-mt-16 bg-white text-cream">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-2 md:gap-16 md:py-28">
        <div>
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
            Né dans le Var, pour les commerces de quartier.
          </h2>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-cream/75">
            Une agence demande souvent plus de 1 000 € pour un beau site, puis des frais à chaque modification. Notre mission : offrir le
            même niveau d&apos;élégance à la boulangerie, au salon ou au bistrot d&apos;à côté, pour le prix d&apos;un repas, et le laisser
            maître de son site.
          </p>
        </div>
        <dl className="border-t border-cream/20">
          {promises.map(([t, d]) => (
            <div key={t} className="border-b border-cream/20 py-5">
              <dt className="font-display text-xl font-semibold">{t}</dt>
              <dd className="mt-1 leading-relaxed text-cream/75">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

