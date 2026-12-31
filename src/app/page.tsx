import { Fragment } from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { SimplePricing } from "@/components/PriceCards";
import { billingEnabled } from "@/lib/billing/stripe";
import { Logo } from "@/components/Logo";
import { HeroDemo } from "@/components/HeroDemo";
import { HowItWorksVideo } from "@/components/HowItWorksVideo";
import { SHOWCASES } from "@/lib/site/showcase";
import { ldJson } from "@/lib/site/structured";
import { OFFERS, PLANS } from "@/lib/pricing";

/* Police du site de démonstration (celle du thème de la boulangerie). */
const demoFont = localFont({ src: "./fonts/DMSerifDisplay.woff2", weight: "400", variable: "--font-demo", display: "swap", adjustFontFallback: "Times New Roman" });

const TITLE = "Créer le site internet de votre commerce avec l'IA | SiteClic";
const DESCRIPTION = `Restaurant, boulangerie, salon de coiffure : décrivez votre commerce, l'IA crée votre site en quelques minutes. Aperçu gratuit, ${OFFERS[0].price} pour le mettre en ligne.`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
};

/* Fiche de SiteClic lue par Google et les assistants IA. Les prix viennent de pricing.ts : jamais de chiffre recopié ici. */
const URL_HOME = "https://siteclic.vercel.app";
const euros = (cents: number) => (cents / 100).toFixed(2);
const homeLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${URL_HOME}/#organisation`, name: "SiteClic", url: URL_HOME, logo: `${URL_HOME}/icon.png`, email: "siteclic.contact@gmail.com" },
    { "@type": "WebSite", "@id": `${URL_HOME}/#site`, name: "SiteClic", url: URL_HOME, inLanguage: "fr-FR", publisher: { "@id": `${URL_HOME}/#organisation` } },
    {
      "@type": "SoftwareApplication", name: "SiteClic", url: URL_HOME, applicationCategory: "BusinessApplication", operatingSystem: "Web",
      description: DESCRIPTION, publisher: { "@id": `${URL_HOME}/#organisation` },
      offers: [
        { "@type": "Offer", name: `${OFFERS[0].name} (paiement unique)`, price: euros(OFFERS[0].cents), priceCurrency: "EUR" },
        ...PLANS.map((p) => ({
          "@type": "Offer", name: `Formule ${p.name}`, description: p.tagline, price: euros(p.monthCents), priceCurrency: "EUR",
          priceSpecification: { "@type": "UnitPriceSpecification", price: euros(p.monthCents), priceCurrency: "EUR", unitText: "mois" },
        })),
      ],
    },
  ],
};

/** Nom affiché, puis métier choisi d'avance dans le questionnaire. */
const trades = [
  ["restaurant", "Restaurant"], ["boulangerie", "Boulangerie"], ["coiffeur", "Coiffeur"], ["fleuriste", "Fleuriste"],
  ["institut de beauté", "Institut de beauté"], ["café", "Café"], ["artisan", "Artisan"], ["boutique", "Boutique"],
] as const;

export default function Home() {
  return (
    <main className={`overflow-x-clip ${demoFont.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(homeLd)} />
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-cream">Aller au contenu</a>
      <Nav />
      <Hero />
      <Examples />
      <HowItWorks />
      <TwoWays />
      <Pricing />
      <Faq />
      <About />
      <FinalCta />
      <Footer />
    </main>
  );
}

/* ---------- Navigation ---------- */
function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-cream/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav aria-label="Sections de la page" className="hidden items-center gap-8 whitespace-nowrap text-sm text-muted lg:flex [&_a]:py-2">
          <a href="#exemples" className="hover:text-ink">Exemples</a>
          <a href="#comment" className="hover:text-ink">Comment ça marche</a>
          <a href="#tarif" className="hover:text-ink">Tarifs</a>
          <a href="#questions" className="hover:text-ink">Questions</a>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/connexion" className="rounded-full px-2 py-2 text-sm font-medium hover:bg-sand sm:px-4">
            <span className="sm:hidden">Connexion</span>
            <span className="hidden sm:inline">Se connecter</span>
          </Link>
          <Link href="/inscription" className="press max-[349px]:hidden whitespace-nowrap rounded-full bg-ink px-3 py-2 sm:px-4 text-sm font-medium text-cream hover:bg-white">
            Créer mon site
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ---------- Hero : la promesse, et la preuve à toucher ---------- */
function Hero() {
  return (
    <section id="contenu" className="mx-auto grid max-w-6xl items-center gap-x-16 gap-y-14 px-5 pb-16 pt-10 md:grid-cols-[1.15fr_1fr] md:pb-24 md:pt-14">
      <div>
        <h1 className="font-display text-[clamp(2.75rem,12.4vw,3.5rem)] font-semibold leading-[.98] md:text-[clamp(3.25rem,6.1vw,5.25rem)]">
          <span className="block">L’élégance d’une agence.</span> <span className="mt-[.18em] block">La simplicité d’un clic.</span>
        </h1>
        <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">
          Décrivez votre commerce : l&apos;IA crée votre site en quelques minutes. Ensuite, pour le modifier, vous écrivez ou vous
          parlez.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
          <Link href="/inscription" className="press rounded-full bg-clic px-7 py-4 text-center font-medium text-onclic hover:bg-clic-dark">
            Créer mon site gratuitement
          </Link>
          <a href="#exemples" className="press rounded-full border border-ink/25 px-7 py-4 text-center font-medium hover:border-ink">
            Voir des exemples
          </a>
        </div>
        <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">Vous voyez votre site avant de payer, et vous arrêtez quand vous voulez.</p>
      </div>
      <HeroDemo />
    </section>
  );
}

/* ---------- Sites d'exemple : de vraies captures des sites, pas des photos d'ambiance ---------- */
function Examples() {
  return (
    <section id="exemples" className="scroll-mt-16 border-y border-line bg-sand py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5">
        <SectionTitle title="À quoi ressemble un site SiteClic ?" />
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-muted">Voici trois sites entiers. Ouvrez-les, faites défiler, essayez les boutons.</p>
      </div>
      {/* Sur téléphone, les trois sites se font glisser du doigt */}
      <ul className="mx-auto mt-12 flex max-w-6xl snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-8 md:overflow-visible">
        {SHOWCASES.map((s) => (
          <li key={s.slug} className="w-[74vw] max-w-[20rem] shrink-0 snap-start md:w-auto md:max-w-none">
            <Link href={`/exemples/${s.slug}`} className="group block">
              <span className="block overflow-hidden rounded-[1.75rem] ring-1 ring-white/15 transition group-hover:ring-2 group-hover:ring-clic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.cover} alt={`Le site de ${s.content.brand.name} sur un téléphone`} width={780} height={1440} loading="lazy" className="block h-auto w-full" />
              </span>
              <span className="mt-5 block font-display text-2xl font-semibold">{s.content.brand.name}</span>
              <span className="mt-1 block text-muted">{s.trade} à {s.city}</span>
              <span className="mt-3 inline-block py-1 font-medium underline decoration-clic decoration-2 underline-offset-4">Ouvrir ce site</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mx-auto max-w-6xl px-5">
        <p className="mt-6 text-sm text-muted">Commerces fictifs, créés pour l&apos;exemple. Photos libres de droits (Pexels).</p>
        <p className="mt-10 max-w-3xl text-lg leading-loose">
          Et pour votre métier ? Commencez par le choisir :{" "}
          {trades.map(([label, trade], i) => (
            <Fragment key={trade}><span className="whitespace-nowrap">
              <Link href={`/inscription?metier=${encodeURIComponent(trade)}`} aria-label={`Créer mon site : ${trade}`} className="inline-block py-1 font-medium underline decoration-line decoration-2 underline-offset-4 hover:decoration-clic">{label}</Link>
              {i < trades.length - 1 ? "," : "."}
            </span>{" "}</Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}

/* ---------- Comment ça marche : les étapes et la vidéo ensemble ---------- */
function HowItWorks() {
  const steps = [
    { t: "Parlez-nous de vous", d: "Le nom de votre commerce, votre ville, vos horaires, ce que vous proposez. Quelques questions simples, c'est tout." },
    { t: "L'IA crée votre site", d: "Textes, mise en page, couleurs : votre site s'affiche sous vos yeux, pensé pour votre métier." },
    { t: "Mettez-le en ligne", d: "Un clic et votre site a son adresse, à partager tout de suite. Google met ensuite quelques jours à le montrer." },
  ];
  return (
    <section id="comment" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-20 md:py-28">
      <SectionTitle title="Trois étapes, aucune technique." />
      <div className="mt-12 grid items-center gap-14 md:grid-cols-[1.4fr_1fr]">
        <ol className="border-t border-line">
          {steps.map((s, i) => (
            <li key={s.t} className="grid grid-cols-[3.5rem_1fr] border-b border-line py-8 sm:grid-cols-[6rem_1fr]">
              <span aria-hidden="true" className="font-display text-5xl font-bold leading-none text-clic sm:text-6xl">{i + 1}</span>
              <div>
                <h3 className="font-display text-2xl font-semibold">{s.t}</h3>
                <p className="mt-2 max-w-md leading-relaxed text-muted">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <HowItWorksVideo />
      </div>
    </section>
  );
}

/* ---------- Créer ou importer ---------- */
function TwoWays() {
  return (
    <section>
      <div className="mx-auto max-w-6xl px-5 pb-20 md:pb-28">
        <SectionTitle title="Partez de zéro, ou de votre site actuel." />
        <div className="mt-14 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl bg-ink p-9 text-cream">
            <h3 className="font-display text-3xl font-semibold">Pas encore de site&nbsp;? Créez-le.</h3>
            <p className="mt-3 leading-relaxed text-cream/70">
              Répondez à quelques questions et découvrez votre site en quelques minutes. L&apos;aperçu est gratuit : vous ne payez que
              si vous le mettez en ligne.
            </p>
            <dl className="mt-7 divide-y divide-cream/10 rounded-2xl border border-cream/10 px-4 text-sm">
              {[["Votre métier ?", "Boulangerie"], ["Votre ville ?", "Bandol"], ["Que proposez-vous ?", "Pain au levain, croissants"]].map(([q, a]) => (
                <div key={q} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="shrink-0 text-cream/65">{q}</dt>
                  <dd className="text-right font-medium">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="rounded-3xl border border-line bg-card p-9">
            <h3 className="font-display text-3xl font-semibold">Votre site a vieilli&nbsp;? Reprenez-le.</h3>
            <p className="mt-3 leading-relaxed text-muted">
              Collez simplement son adresse. L&apos;IA récupère vos textes et vos photos, puis les présente dans un design moderne et
              soigné.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl border border-dashed border-line p-4 text-muted">
                <p className="font-medium">Avant</p>
                <div className="mt-3 space-y-1.5">
                  <div className="h-2 w-3/4 rounded bg-[#c9c9c9]" />
                  <div className="h-10 rounded bg-[#dcdcdc]" />
                  <div className="h-2 w-1/2 rounded bg-[#c9c9c9]" />
                </div>
              </div>
              <div className="rounded-2xl border border-ink/10 bg-cream p-4">
                <p className="font-medium text-clic">Après</p>
                <div className="mt-3 space-y-1.5">
                  <div className="h-2 w-2/3 rounded bg-ink" />
                  <div className="h-10 rounded bg-clic" />
                  <div className="h-2 w-1/3 rounded-full bg-clic" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Tarif ---------- */
function Pricing() {
  return (
    <section id="tarif" className="scroll-mt-20 border-y border-line bg-sand">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <div className="max-w-2xl">
          <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Un site. Une formule. Tout est clair.</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Vous ne payez que le jour où vous décidez de mettre votre site en ligne.
          </p>
        </div>
        <div className="mt-12">
          <SimplePricing trialPass={billingEnabled()} />
        </div>
        <Link href="/inscription" className="press mt-6 block max-w-sm rounded-full bg-ink py-4 text-center font-medium text-cream hover:bg-white">
          Créer mon site gratuitement
        </Link>
      </div>
    </section>
  );
}

/* ---------- Questions ---------- */
function Faq() {
  const qs = [
    ["Faut-il savoir utiliser un ordinateur ?", "Non. Si vous savez envoyer un message sur votre téléphone, vous savez utiliser SiteClic."],
    ["Qu'est-ce qui est gratuit ?", "Créer votre site et le voir en aperçu. Vous payez seulement quand vous le mettez en ligne : 20 € le site, puis votre formule (dès 2,50 € par mois, la formule Pro ajoute par exemple le plan de salle et l'agenda en ligne, la formule Premium le mode cinéma et votre nom de domaine). L'assistant IA de réservation et le standard téléphonique restent à part."],
    ["Mon site actuel peut-il être repris ?", "Oui. Donnez son adresse, l'IA récupère vos textes et vos photos et les met en valeur dans un nouveau design."],
    ["Je n'ai pas de belles photos, c'est grave ?", "Non. Votre site est déjà élégant sans photo, et vous pouvez en ajouter plus tard, directement depuis votre téléphone."],
    ["Mes clients peuvent-ils réserver ou commander ?", "Oui. Réservation de table avec plan de salle, prise de rendez-vous, commande à emporter, cartes cadeaux : vous activez ce dont vous avez besoin."],
    ["Combien de temps pour être sur Google ?", "Votre site est en ligne tout de suite. Google met ensuite de quelques jours à quelques semaines pour le montrer. Pour aller plus vite, ajoutez son lien sur votre fiche Google et vos réseaux."],
    ["Puis-je avoir mon propre nom (monresto.fr) ?", "Oui. Votre propre nom de domaine est compris dans la formule Premium. Sans lui, votre site a une adresse SiteClic, qui marche aussi très bien."],
    ["Si j'arrête, je garde mon site ?", "Oui. Votre site vous appartient : vous pouvez le télécharger à tout moment, même si vous arrêtez SiteClic."],
    ["Et si j'ai un problème ?", "Envoyez-nous un message à siteclic.contact@gmail.com, nous répondrons le plus rapidement possible. L'aide intégrée reste aussi disponible jour et nuit."],
    ["Puis-je arrêter quand je veux ?", "Oui, les formules sont sans engagement. Vous arrêtez ou changez de formule en un clic depuis votre espace."],
  ];
  return (
    <section id="questions" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-24">
      <SectionTitle title="Questions fréquentes" />
      <div className="mt-12 divide-y divide-line border-y border-line">
        {qs.map(([q, a]) => (
          <details key={q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl font-medium">
              {q}
              <span className="text-2xl font-light text-clic transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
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
    <section id="qui-sommes-nous" className="scroll-mt-16 bg-ink text-cream">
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

/* ---------- Appel final ---------- */
function FinalCta() {
  return (
    <section className="bg-clic text-onclic">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-20">
        <div>
          <h2 className="max-w-2xl font-display text-5xl font-semibold leading-none sm:text-6xl">Votre commerce mérite d&apos;être vu.</h2>
          <p className="mt-5 max-w-md text-lg">Voyez votre futur site dans quelques minutes, sans payer.</p>
        </div>
        <Link href="/inscription" className="press shrink-0 rounded-full bg-onclic px-8 py-4 font-medium text-white hover:bg-black focus-visible:outline-onclic">
          Créer mon site gratuitement
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center">
        <Logo />
        <nav aria-label="Informations" className="flex flex-wrap gap-x-5 [&_a]:py-2">
          <a href="mailto:siteclic.contact@gmail.com" className="hover:text-ink">siteclic.contact@gmail.com</a>
          <Link href="/mentions-legales" className="hover:text-ink">Mentions légales</Link>
          <Link href="/confidentialite" className="hover:text-ink">Confidentialité</Link>
          <Link href="/cgv" className="hover:text-ink">Conditions de vente</Link>
        </nav>
        <p>© {new Date().getFullYear()} SiteClic · Votre site en un clic</p>
      </div>
    </footer>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <h2 className="max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h2>;
}
