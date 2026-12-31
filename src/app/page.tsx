import type { Metadata } from "next";
import Link from "next/link";
import { SimplePricing } from "@/components/PriceCards";
import { billingEnabled } from "@/lib/billing/stripe";
import { Logo } from "@/components/Logo";
import { CreateLink, Footer, Questions } from "@/components/home/parts";
import { ldJson } from "@/lib/site/structured";
import { OFFERS, PLANS } from "@/lib/pricing";
import "./home.css";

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

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(homeLd)} />
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-cream">Aller au contenu</a>
      <Nav />
      <Hero />
      {/* Le bouton du bas reste à l'écran tant que ce bloc est visible (téléphone) : du CSS, aucun script. */}
      <div>
        <Examples />
        <HowItWorks />
        <Pricing />
        <Faq />
        <div className="sticky bottom-0 z-20 border-t border-line bg-cream px-5 pb-[calc(.625rem+env(safe-area-inset-bottom))] pt-2.5 md:hidden">
          <CreateLink className="py-3.5" />
        </div>
      </div>
      <FinalCta />
      <Footer />
    </main>
  );
}

/* ---------- Navigation ---------- */
function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-cream">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Logo />
        <nav aria-label="Sections de la page" className="hidden items-center gap-8 whitespace-nowrap text-sm text-ink/75 lg:flex [&_a]:py-2">
          <a href="#exemples" className="hover:text-ink">Exemples</a>
          <a href="#comment" className="hover:text-ink">Comment ça marche</a>
          <a href="#tarif" className="hover:text-ink">Tarifs</a>
          <a href="#questions" className="hover:text-ink">Questions</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/connexion" className="rounded-full px-2 py-2.5 text-sm font-medium hover:bg-sand md:px-4">
            <span className="md:hidden">Connexion</span>
            <span className="hidden md:inline">Se connecter</span>
          </Link>
          <Link href="/inscription" className="press hidden whitespace-nowrap rounded-full bg-clic px-5 py-2.5 text-sm font-semibold text-onclic hover:bg-clic-dark md:block">
            Créer mon site
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ---------- Ouverture : la promesse, un bouton, un site en grand ---------- */
function Hero() {
  return (
    <section id="contenu" className="md:relative md:flex md:min-h-[min(48rem,calc(100svh-4rem))] md:items-center">
      <div className="mx-auto w-full max-w-6xl px-5 pt-8 md:py-14">
        <div className="md:w-[46%] md:pr-6">
          <h1 className="font-display text-[clamp(2.5rem,12.3vw,3.5rem)] font-bold leading-[.98] tracking-[-.035em] md:text-[clamp(3rem,5vw,4.75rem)]">
            <span className="block">L’élégance d’une agence.</span> <span className="mt-[.18em] block">La simplicité d’un clic.</span>
          </h1>
          <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-ink/80 md:mt-7 md:text-xl md:leading-relaxed">
            Décrivez votre commerce, l&apos;IA crée votre site. Vous le voyez avant de payer.
          </p>
          <CreateLink className="mt-6 py-4 md:mt-9 md:w-fit md:px-10" />
        </div>
      </div>
      {/* Téléphone : bord à bord sous le bouton. Ordinateur : la page sort par la droite. */}
      <Link href="/exemples/maison-avelline" className="mt-7 block md:absolute md:inset-y-8 md:left-1/2 md:right-0 md:mt-0">
        <picture className="block h-full overflow-hidden rounded-t-[1.75rem] md:rounded-l-[1.75rem] md:rounded-tr-none">
          <source media="(min-width: 768px)" srcSet="/captures/maison-avelline-ordi.webp" width={1920} height={1420} />
          <img src="/captures/maison-avelline.webp" alt="Le site d'une boulangerie, créé avec SiteClic : ouvrir l'exemple" width={780} height={720} fetchPriority="high" className="block h-auto w-full md:h-full md:object-cover md:object-left" />
        </picture>
      </Link>
    </section>
  );
}

/* ---------- Exemples : un vrai site défile dans un téléphone ---------- */
const examples = [
  { id: "coiffeur", label: "Coiffeur", slug: "atelier-ondine" },
  { id: "restaurant", label: "Restaurant", slug: "bistrot-lumen" },
];

function Examples() {
  return (
    <section id="exemples" className="home-ex scroll-mt-16 bg-white py-16 text-cream md:py-24">
      <div className="mx-auto max-w-6xl px-5 md:grid md:grid-cols-[1fr_1.35fr] md:items-center md:gap-16">
        <div className="home-rise">
          <Title>Un beau site pour chaque métier.</Title>
          <p className="mt-4 hidden max-w-sm text-lg leading-relaxed text-cream/75 md:block">Ouvrez-les et essayez les boutons. Ce sont des commerces fictifs, créés pour l&apos;exemple.</p>
        </div>
        {/* Sur téléphone, on choisit le métier ; sur ordinateur, les deux sites sont côte à côte. Boutons radio : marche sans script. */}
        <fieldset className="mt-4 md:mt-0 md:grid md:grid-cols-2 md:gap-10">
          <legend className="sr-only">Choisir un métier</legend>
          <div className="flex gap-7 md:hidden">
            {examples.map((e, i) => (
              <label key={e.id} className="home-tab cursor-pointer py-3 font-display text-xl font-semibold">
                <input type="radio" name="metier" id={`ex-${e.id}`} defaultChecked={i === 0} className="sr-only" />
                {e.label}
              </label>
            ))}
          </div>
          {examples.map((e) => (
            <div key={e.id} data-ex={e.id} className="mt-5 text-center md:mt-0">
              <Link href={`/exemples/${e.slug}`} className="block">
                <span className="mx-auto block w-[min(100%,18.75rem)] rounded-[2.75rem] bg-black p-[9px]">
                  <span className="block aspect-[1/2] overflow-hidden rounded-[2.2rem]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/captures/${e.slug}.webp`} alt={`Le site d'un commerce, ${e.label.toLowerCase()}, sur un téléphone`} width={600} height={3280} loading="lazy" className="home-scroll block h-auto w-full" />
                  </span>
                </span>
                <span className="mt-4 inline-block py-2 font-medium underline decoration-clic decoration-2 underline-offset-4">Ouvrir ce site</span>
              </Link>
            </div>
          ))}
        </fieldset>
        <p className="text-center text-[.9375rem] text-cream/75 md:hidden">Commerces fictifs, créés pour l&apos;exemple.</p>
      </div>
    </section>
  );
}

/* ---------- Comment ça marche ---------- */
function HowItWorks() {
  const steps = [
    { t: "Répondez à quelques questions", d: "Votre métier, votre ville, vos horaires." },
    { t: "L'IA crée votre site", d: "Il s'affiche sous vos yeux. Pour le changer, écrivez ou parlez." },
    { t: "Mettez-le en ligne", d: "Votre site a son adresse, à partager tout de suite." },
  ];
  return (
    <section id="comment" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 md:py-24">
      <div className="home-rise"><Title>Trois étapes, aucune technique.</Title></div>
      <ol className="mt-9 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-12">
        {steps.map((s, i) => (
          <li key={s.t} className="home-rise grid grid-cols-[3.25rem_1fr] md:block">
            <span aria-hidden="true" className="font-display text-5xl font-bold leading-[.8] text-clic md:text-7xl">{i + 1}</span>
            <div>
              <h3 className="font-display text-2xl font-semibold leading-tight md:mt-7">{s.t}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-ink/80">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- Prix : le détail complet est sur /tarifs ---------- */
function Pricing() {
  return (
    <section id="tarif" className="scroll-mt-16 bg-white py-16 text-cream md:py-24">
      <div className="home-rise mx-auto max-w-6xl px-5">
        <SimplePricing trialPass={billingEnabled()} />
        <Link href="/tarifs" className="mt-4 inline-block py-3 font-medium underline decoration-clic decoration-2 underline-offset-4">Voir tous les prix et options</Link>
      </div>
    </section>
  );
}

/* ---------- Quatre questions : toutes les autres sont sur /tarifs ---------- */
function Faq() {
  const qs: [string, string][] = [
    ["Faut-il savoir utiliser un ordinateur ?", "Non. Si vous savez envoyer un message sur votre téléphone, vous savez utiliser SiteClic."],
    ["Qu'est-ce qui est gratuit ?", `Créer votre site et le voir en aperçu. Vous payez seulement pour le mettre en ligne : ${OFFERS[0].price} le site, puis votre formule dès ${PLANS[0].month} par mois.`],
    ["Mes clients peuvent-ils réserver ?", "Oui : une table, un rendez-vous ou une commande à emporter. Vous activez seulement ce dont vous avez besoin."],
    ["Puis-je arrêter quand je veux ?", "Oui, les formules sont sans engagement. Votre site vous appartient et vous pouvez le télécharger à tout moment."],
  ];
  return (
    <section id="questions" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-16 md:grid md:grid-cols-[1fr_1.6fr] md:gap-16 md:py-24">
      <div className="home-rise"><Title>Vos questions.</Title></div>
      <div className="home-rise mt-6 md:mt-0">
        <Questions items={qs} />
        <Link href="/tarifs#questions" className="mt-5 inline-block py-3 font-medium underline decoration-clic decoration-2 underline-offset-4">Voir toutes les questions</Link>
      </div>
    </section>
  );
}

/* ---------- Bouton final ---------- */
function FinalCta() {
  return (
    <section className="bg-clic text-onclic">
      <div className="home-rise mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-16 md:flex-row md:items-end md:py-24">
        <div>
          <h2 className="max-w-2xl font-display text-5xl font-bold leading-[.96] tracking-[-.035em] md:text-7xl">Votre commerce mérite d&apos;être&nbsp;vu.</h2>
          <p className="mt-5 max-w-md text-lg">Voyez votre futur site dans quelques minutes, sans payer.</p>
        </div>
        <Link href="/inscription" className="press shrink-0 rounded-full bg-onclic px-10 py-4 text-lg font-semibold text-white hover:bg-black focus-visible:outline-onclic">
          Créer mon site
        </Link>
      </div>
    </section>
  );
}

function Title({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-[clamp(2.1rem,9.7vw,2.6rem)] font-bold leading-[1.02] tracking-[-.035em] md:text-6xl">{children}</h2>;
}
