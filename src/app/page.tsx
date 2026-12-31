import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { SimplePricing } from "@/components/PriceCards";
import { billingEnabled } from "@/lib/billing/stripe";
import { Logo } from "@/components/Logo";
import { HeroDemo } from "@/components/HeroDemo";
import { HowItWorksVideo } from "@/components/HowItWorksVideo";
import { ClickFinale } from "@/components/home/ClickFinale";
import { Cursor } from "@/components/home/Cursor";
import { ExampleSites } from "@/components/home/ExampleSites";
import { HeroStage } from "@/components/home/HeroStage";
import { OldNew } from "@/components/home/OldNew";
import "@/components/home/home.css";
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
      {/* Le bouton du bas reste collé à l'écran tant que ce bloc est visible (téléphone) : du CSS, aucun script. */}
      <div>
        <Examples />
        <EditDemo />
        <HowItWorks />
        <Refresh />
        <Pricing />
        <About />
        <Faq />
        <StickyCta />
      </div>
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
          <Link href="/inscription" className="press hidden whitespace-nowrap rounded-full bg-clic px-5 py-2.5 text-sm font-semibold text-onclic hover:bg-clic-dark md:block">
            Créer mon site
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ---------- Ouverture : la promesse, et un site entier juste dessous ---------- */
function Hero() {
  return (
    <HeroStage
      sites={(["maison-avelline", "atelier-ondine"] as const).map((slug) => ({ slug, name: SHOWCASES.find((e) => e.slug === slug)!.content.brand.name }))}
    >
      <h1 className="font-display text-[clamp(2.6rem,12.4vw,3.5rem)] font-semibold leading-[.98] md:text-[clamp(3rem,5vw,4.75rem)]">
        <span className="block">L’élégance d’une agence.</span> <span className="mt-[.18em] block">La simplicité d’un <span data-clic="" className="inline-block">clic.</span></span>
      </h1>
      <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-soft md:mt-7 md:text-xl md:leading-relaxed">
        Décrivez votre commerce, l&apos;IA crée votre site. Vous le voyez avant de payer.
      </p>
      <CreateLink className="mt-6 md:mt-9 md:w-fit md:px-10" />
    </HeroStage>
  );
}

/** Le même bouton partout : même nom, même couleur. */
function CreateLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/inscription" className={`press block rounded-full bg-clic px-7 py-4 text-center text-lg font-semibold text-onclic hover:bg-clic-dark ${className}`}>
      Créer mon site
    </Link>
  );
}

function StickyCta() {
  return <div className="cta-bar md:hidden"><CreateLink /></div>;
}

/* ---------- Sites d'exemple : de vraies captures, de haut en bas ---------- */
function Examples() {
  return (
    <section id="exemples" className="ex-section scroll-mt-16 bg-sand py-16 md:py-28">
      <div className="mx-auto max-w-6xl px-5">
        <SectionTitle title="Un site par métier, jamais le même." />
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-soft">Ouvrez-les, essayez les boutons. Ces commerces sont fictifs, créés pour l&apos;exemple.</p>
      </div>
      <ExampleSites items={SHOWCASES.map((s) => ({ slug: s.slug, name: s.content.brand.name, place: `${s.trade} à ${s.city}`, long: `/captures/${s.slug}-long.webp` }))} />
    </section>
  );
}

/* ---------- Modifier : la démonstration à toucher ---------- */
function EditDemo() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-16 md:py-28">
      <HeroDemo title={<SectionTitle title="Pour le changer, dites-le." />} />
    </section>
  );
}

/* ---------- Comment ça marche ---------- */
function HowItWorks() {
  const steps = [
    { t: "Dites votre métier", d: null },
    { t: "Répondez à quelques questions", d: "Votre ville, vos horaires, ce que vous proposez. L'IA écrit les textes et choisit la mise en page." },
    { t: "Mettez-le en ligne", d: "Votre site a son adresse, à partager tout de suite. Google met ensuite quelques jours à le montrer." },
  ];
  return (
    <section id="comment" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-28">
        <div className="flex flex-col gap-x-10 md:flex-row md:items-end md:justify-between">
          <SectionTitle title="Trois étapes, aucune technique." />
          <div className="hidden md:block"><HowItWorksVideo compact /></div>
        </div>
        <ol className="mt-10 grid gap-10 md:mt-16 md:grid-cols-3 md:gap-12">
          {steps.map((s, i) => (
            <li key={s.t} className="grid grid-cols-[3.25rem_1fr] md:block">
              <span aria-hidden="true" className="font-display text-5xl font-bold leading-[.8] text-clic md:text-8xl">{i + 1}</span>
              <div>
                <h3 className="font-display text-2xl font-semibold leading-tight md:mt-8 md:text-3xl">{s.t}</h3>
                {s.d ? <p className="mt-2 max-w-md text-lg leading-relaxed text-soft md:mt-3">{s.d}</p> : (
                  <ul className="mt-3 flex flex-wrap gap-x-5 text-lg">
                    {trades.map(([label, trade]) => (
                      <li key={trade}>
                        <Link href={`/inscription?metier=${encodeURIComponent(trade)}`} aria-label={`Créer mon site : ${trade}`} className="inline-block py-2 font-medium first-letter:uppercase underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-clic">{label}</Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="md:hidden"><HowItWorksVideo compact /></div>
      </div>
    </section>
  );
}

/* ---------- Reprendre son site actuel ---------- */
function Refresh() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-9 px-5 py-16 md:grid-cols-[1fr_1.1fr] md:gap-16 md:py-28">
        <div>
          <SectionTitle title="Votre site a vieilli&nbsp;? Reprenez-le." />
          <p className="mt-4 max-w-md text-lg leading-relaxed text-soft">
            Collez son adresse. L&apos;IA récupère vos textes et vos photos, et les présente dans un nouveau design.
          </p>
        </div>
        <OldNew />
      </div>
    </section>
  );
}

/* ---------- Tarif ---------- */
function Pricing() {
  return (
    <section id="tarif" className="scroll-mt-16 bg-sand">
      <div className="mx-auto max-w-6xl px-5 py-16 md:py-28">
        <SimplePricing trialPass={billingEnabled()} />
      </div>
    </section>
  );
}

/* ---------- Questions ---------- */
function Faq() {
  const qs = [
    ["Faut-il savoir utiliser un ordinateur ?", "Non. Si vous savez envoyer un message sur votre téléphone, vous savez utiliser SiteClic."],
    ["Qu'est-ce qui est gratuit ?", "Créer votre site et le voir en aperçu. Vous payez seulement quand vous le mettez en ligne : 20 € le site, puis votre formule (dès 2,50 € par mois, la formule Pro ajoute par exemple le plan de salle et l'agenda en ligne, la formule Premium le mode cinéma et votre nom de domaine). L'assistant IA de réservation et le standard téléphonique restent à part."],
    ["Je n'ai pas de belles photos, c'est grave ?", "Non. Votre site est déjà élégant sans photo, et vous pouvez en ajouter plus tard, directement depuis votre téléphone."],
    ["Mes clients peuvent-ils réserver ou commander ?", "Oui. Réservation de table avec plan de salle, prise de rendez-vous, commande à emporter, cartes cadeaux : vous activez ce dont vous avez besoin."],
    ["Combien de temps pour être sur Google ?", "Votre site est en ligne tout de suite. Google met ensuite de quelques jours à quelques semaines pour le montrer. Pour aller plus vite, ajoutez son lien sur votre fiche Google et vos réseaux."],
    ["Puis-je avoir mon propre nom (monresto.fr) ?", "Oui. Votre propre nom de domaine est compris dans la formule Premium. Sans lui, votre site a une adresse SiteClic, qui marche aussi très bien."],
    ["Puis-je arrêter quand je veux ?", "Oui, les formules sont sans engagement : vous arrêtez ou changez en un clic depuis votre espace. Votre site vous appartient, vous pouvez le télécharger à tout moment, même si vous arrêtez SiteClic."],
    ["Et si j'ai un problème ?", "Envoyez-nous un message à siteclic.contact@gmail.com, nous répondrons le plus rapidement possible. L'aide intégrée reste aussi disponible jour et nuit."],
  ];
  return (
    <section id="questions" className="mx-auto max-w-3xl scroll-mt-16 px-5 pb-10 pt-16 md:py-28">
      <SectionTitle title="Questions fréquentes" />
      <div className="mt-8 divide-y divide-line border-y md:mt-12 border-line">
        {qs.map(([q, a]) => (
          <details key={q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-xl font-medium">
              {q}
              <span className="text-2xl font-light text-clic transition group-open:rotate-45">+</span>
            </summary>
            <p className="pb-5 leading-relaxed text-soft">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* ---------- Qui sommes-nous (la marque, sans personne présentée) ---------- */
function About() {
  return (
    <section id="qui-sommes-nous" className="scroll-mt-16 bg-ink text-cream">
      <div className="mx-auto grid max-w-6xl gap-5 px-5 py-14 md:grid-cols-2 md:items-end md:gap-16 md:py-24">
        <SectionTitle title="Né dans le Var, pour les commerces de quartier." />
        <p className="max-w-lg text-lg leading-relaxed text-cream/80">
          Une boulangerie, un salon ou un bistrot mérite un site aussi soigné que celui d&apos;une grande marque, sans dépendre de
          quelqu&apos;un pour changer un prix.
        </p>
      </div>
    </section>
  );
}

/* ---------- Appel final ---------- */
function FinalCta() {
  return (
    <ClickFinale>
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-10 px-5 py-20 md:min-h-[80svh] md:flex-row md:items-end md:py-28">
        <div className="self-center">
          <h2 className="max-w-3xl font-display text-[clamp(3rem,8vw,6.5rem)] font-semibold leading-[.95]">Votre commerce mérite d&apos;être vu.</h2>
          <p className="mt-6 max-w-md text-lg">Voyez votre futur site dans quelques minutes, sans payer.</p>
        </div>
        <span className="relative shrink-0">
          <Link href="/inscription" className="finale-btn press block rounded-full px-10 py-5 text-lg font-semibold focus-visible:outline-onclic">Créer mon site</Link>
          <Cursor className="pointer-events-none absolute -bottom-12 -right-5 h-16 w-16" />
        </span>
      </div>
    </ClickFinale>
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
  return <h2 className="max-w-2xl font-display text-[clamp(2.25rem,9.6vw,2.75rem)] font-semibold leading-[1.02] md:text-6xl md:leading-none">{title}</h2>;
}
