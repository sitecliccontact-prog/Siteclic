import type { Metadata } from "next";
import Link from "next/link";
import { SimplePricing } from "@/components/PriceCards";
import { billingEnabled } from "@/lib/billing/stripe";
import { Logo } from "@/components/Logo";
import { HeroBuilder } from "@/components/HeroBuilder";
import { HowItWorksVideo } from "@/components/HowItWorksVideo";
import { SHOWCASES } from "@/lib/site/showcase";
import { ldJson } from "@/lib/site/structured";
import { OFFERS, PLANS } from "@/lib/pricing";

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
  ["Restaurants", "Restaurant"], ["Boulangeries", "Boulangerie"], ["Coiffeurs", "Coiffeur"], ["Fleuristes", "Fleuriste"],
  ["Instituts de beauté", "Institut de beauté"], ["Cafés", "Café"], ["Artisans", "Artisan"], ["Boutiques", "Boutique"],
] as const;

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldJson(homeLd)} />
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-cream">Aller au contenu</a>
      <Nav />
      <Hero />
      <Trades />
      <Examples />
      <HowItWorksVideo />
      <HowItWorks />
      <TwoWays />
      <EditByWriting />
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
        <nav aria-label="Sections de la page" className="hidden items-center gap-8 text-sm text-muted md:flex [&_a]:py-2">
          <a href="#exemples" className="hover:text-ink">Exemples</a>
          <a href="#comment" className="hover:text-ink">Comment ça marche</a>
          <a href="#tarif" className="hover:text-ink">Tarifs</a>
          <a href="#questions" className="hover:text-ink">Questions</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/connexion" className="rounded-full px-3 py-2 text-sm font-medium hover:bg-sand sm:px-4">
            <span className="sm:hidden">Connexion</span>
            <span className="hidden sm:inline">Se connecter</span>
          </Link>
          <Link href="/inscription" className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-cream transition hover:bg-white">
            Créer mon site
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ---------- Hero ---------- */
function Hero() {
  return (
    <section id="contenu" className="grain relative">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-16 pt-12 md:grid-cols-[1.1fr_1fr] md:pt-24">
        <div>
          <p className="rise inline-flex items-center gap-2 rounded-full border border-line bg-card/70 px-3 py-1 text-xs font-medium text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-clic" /> Création de site internet pour les commerces
          </p>
          <h1 className="rise rise-2 mt-6 font-display text-[2.9rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl md:text-[4.4rem]">
            L&apos;élégance d&apos;une agence.{" "}
            <span className="block text-ink/40">La simplicité d&apos;un <em className="font-medium italic text-clic">clic</em>.</span>
          </h1>
          <p className="rise rise-3 mt-6 max-w-lg text-lg leading-relaxed text-muted">
            Décrivez votre commerce : notre IA crée votre site en quelques minutes. Pour le modifier, écrivez ou parlez.
          </p>
          <div className="rise rise-3 mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/inscription" className="rounded-full bg-clic px-7 py-4 text-center font-medium text-onclic shadow-[0_10px_30px_-10px_rgba(255,91,31,.6)] transition hover:bg-clic-dark">
              Créer mon site gratuitement
            </Link>
            <a href="#exemples" className="rounded-full border border-ink/15 px-7 py-4 text-center font-medium transition hover:border-ink">
              Voir des exemples
            </a>
          </div>
          <p className="mt-5 text-sm text-muted">Aperçu offert · Sans engagement · Aucune compétence technique</p>
        </div>
        <div className="rise rise-2">
          <HeroBuilder />
        </div>
      </div>
    </section>
  );
}

/* ---------- Métiers ---------- */
function Trades() {
  return (
    <section className="border-y border-line bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-8 gap-y-3 px-5 py-6 text-sm text-muted">
        {trades.map(([label, trade]) => (
          <Link key={trade} href={`/inscription?metier=${encodeURIComponent(trade)}`} aria-label={`Créer mon site : ${trade}`} className="py-2 font-display text-base italic underline decoration-line underline-offset-8 transition hover:text-ink hover:decoration-clic">{label}</Link>
        ))}
      </div>
    </section>
  );
}

/* ---------- Sites d'exemple ---------- */
function Examples() {
  return (
    <section id="exemples" className="mx-auto max-w-6xl scroll-mt-20 px-5 pb-10 pt-20">
      <SectionTitle title="Voyez à quoi ressemble un site SiteClic." />
      <p className="mx-auto mt-4 max-w-xl text-center text-lg text-muted">Ouvrez-les, faites défiler, essayez les boutons : ce sont de vrais sites.</p>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {SHOWCASES.map((s) => (
          <Link key={s.slug} href={`/exemples/${s.slug}`} className="group block overflow-hidden rounded-3xl border border-line bg-card transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-35px_rgba(18,19,26,.45)]">
            <div className="relative aspect-[4/5] overflow-hidden bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.cover} alt={`Site d'exemple ${s.content.brand.name}`} width={800} height={1000} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/70">{s.trade} · {s.city}</p>
                <p className="mt-2 font-display text-3xl font-semibold">{s.content.brand.name}</p>
                <p className="mt-1 text-white/75">{s.content.brand.tagline}</p>
              </div>
            </div>
            <div className="flex items-center justify-between px-6 py-4 text-sm">
              <span className="font-medium">Voir le site</span>
              <span className="text-clic transition group-hover:translate-x-1">→</span>
            </div>
          </Link>
        ))}
      </div>
      <p className="mt-5 text-center text-xs text-muted">Commerces fictifs, créés pour l&apos;exemple. Photos libres de droits (Pexels).</p>
    </section>
  );
}

/* ---------- Comment ça marche ---------- */
function HowItWorks() {
  const steps = [
    { n: "01", t: "Parlez-nous de vous", d: "Le nom de votre commerce, votre ville, vos horaires, ce que vous proposez. Quelques questions simples, c'est tout." },
    { n: "02", t: "L'IA crée votre site", d: "Textes, mise en page, couleurs : un site élégant, pensé pour votre métier, s'affiche sous vos yeux." },
    { n: "03", t: "Mettez-le en ligne", d: "Un clic et votre site a son adresse, à partager tout de suite. Google met ensuite quelques jours à le montrer." },
  ];
  return (
    <section id="comment" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-24">
      <SectionTitle title="Trois étapes, aucune technique." />
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="rounded-3xl border border-line bg-card p-8">
            <p className="font-display text-5xl font-light text-clic">{s.n}</p>
            <h3 className="mt-6 font-display text-2xl font-semibold">{s.t}</h3>
            <p className="mt-3 leading-relaxed text-muted">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- Créer ou importer ---------- */
function TwoWays() {
  return (
    <section className="bg-sand/60">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionTitle title="Partez de zéro, ou de votre site actuel." />
        <div className="mt-14 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl bg-ink p-9 text-cream">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#b8360a]">Pas encore de site ?</p>
            <h3 className="mt-4 font-display text-3xl font-semibold">Créez-le avec l&apos;IA</h3>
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
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-clic">Votre site a vieilli ?</p>
            <h3 className="mt-4 font-display text-3xl font-semibold">Offrez-lui une seconde vie</h3>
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
                  <div className="h-10 rounded bg-[linear-gradient(135deg,#ff5b1f,#3e1f12)]" />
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

/* ---------- Modifier en écrivant ---------- */
function EditByWriting() {
  const examples = [
    ["Change mes horaires, on ferme à 19h le samedi", "Horaires mis à jour sur toutes les pages."],
    ["Ajoute la photo de mes nouveaux croissants", "Photo ajoutée dans la galerie, en première position."],
    ["La baguette passe à 1,30 €", "Prix modifié dans votre carte."],
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <div className="grid items-center gap-14 md:grid-cols-2">
        <div>
          <SectionTitle title="Écrivez ou dites-le : votre site change." align="left" />
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Plus besoin d&apos;appeler quelqu&apos;un ni de chercher le bon bouton. Écrivez ou dictez ce que vous voulez, comme dans un message :
            c&apos;est fait en quelques secondes.
          </p>
        </div>
        <div className="space-y-4 rounded-[2rem] border border-line bg-card p-5 shadow-[0_30px_60px_-35px_rgba(18,19,26,.35)] sm:p-7">
          {examples.map(([q, a]) => (
            <div key={q} className="space-y-2">
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ink px-4 py-3 text-[15px] text-cream">{q}</div>
              <div className="flex w-fit max-w-[85%] items-start gap-2 rounded-2xl rounded-bl-md bg-sand px-4 py-3 text-[15px]">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-clic text-[10px] text-onclic">✓</span>
                {a}
              </div>
            </div>
          ))}
          <div className="flex items-center gap-1.5 px-1 pt-1 text-muted">
            <span className="dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="dot h-1.5 w-1.5 rounded-full bg-muted" />
            <span className="dot h-1.5 w-1.5 rounded-full bg-muted" />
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
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-clic">Tarifs</p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Un site. Une formule. Tout est clair.</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Vous ne payez que le jour où vous décidez de mettre votre site en ligne.
          </p>
        </div>
        <div className="mt-12">
          <SimplePricing trialPass={billingEnabled()} />
        </div>
        <Link href="/inscription" className="mx-auto mt-10 block max-w-sm rounded-full bg-ink py-4 text-center font-medium text-cream transition hover:opacity-90">
          Essayer gratuitement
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
    <section id="qui-sommes-nous" className="scroll-mt-20 px-5 pb-24">
      <div className="mx-auto max-w-6xl rounded-[2.5rem] bg-ink px-6 py-16 text-cream sm:px-12">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#b8360a]">Qui sommes-nous</p>
        <h2 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          SiteClic est né dans le Var, pour les commerces de quartier.
        </h2>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-cream/70">
          Une agence demande souvent plus de 1 000 € pour un beau site, puis des frais à chaque modification. Notre mission : offrir le
          même niveau d&apos;élégance à la boulangerie, au salon ou au bistrot d&apos;à côté, pour le prix d&apos;un repas, et le laisser
          maître de son site.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map(([t, d]) => (
            <div key={t} className="rounded-3xl border border-cream/15 bg-cream/[0.05] p-6">
              <p className="font-display text-xl font-semibold">{t}</p>
              <p className="mt-2 leading-relaxed text-cream/65">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Appel final ---------- */
function FinalCta() {
  return (
    <section className="px-5 pb-24">
      <div className="grain mx-auto max-w-6xl rounded-[2.5rem] border border-line bg-card px-6 py-16 text-center sm:py-20">
        <h2 className="mx-auto max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Votre commerce mérite d&apos;être vu.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">Découvrez votre futur site dans quelques minutes. C&apos;est gratuit.</p>
        <Link href="/inscription" className="mt-9 inline-block rounded-full bg-clic px-8 py-4 font-medium text-onclic transition hover:bg-clic-dark">
          Créer mon site gratuitement
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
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

function SectionTitle({ title, align = "center" }: { title: string; align?: "center" | "left" }) {
  return (
    <div className={align === "center" ? "text-center" : ""}>
      <h2 className={`font-display text-4xl font-semibold tracking-tight sm:text-5xl ${align === "center" ? "mx-auto max-w-2xl" : ""}`}>
        {title}
      </h2>
    </div>
  );
}
