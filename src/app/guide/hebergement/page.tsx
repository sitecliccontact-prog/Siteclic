import type { Metadata } from "next";
import { headers } from "next/headers";
import { HOSTING } from "@/lib/pricing";
import { CopyLine } from "./CopyLine";

export const metadata: Metadata = { title: "Guide téléphone : hébergement · SiteClic", robots: { index: false, follow: false } };

/* Fiche à lire au téléphone pendant une vente : faire héberger le site par le client lui-même,
   sans avoir à l'aider ensuite (l'appli et son aide IA font le reste). */
export default async function PhoneGuide() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "siteclic.vercel.app";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const link = `${proto}://${host}/heberger`;
  const sms = `Bonjour, voici le lien pour mettre votre site à votre nom (5 minutes, l'appli vous guide pas à pas) : ${link}`;

  return (
    <main className="min-h-dvh bg-[#0b0b0d] px-4 pb-20 pt-8 text-[#f5f4f0] sm:px-6">
      <div className="mx-auto max-w-xl">
        <p className="text-xs font-medium uppercase tracking-[.22em] text-[#ff5b1f]">Fiche vendeur</p>
        <h1 className="mt-2 font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.03em]">Au téléphone : le client héberge son site</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-white/60">À lire pendant l&apos;appel. Ensuite, le client se débrouille seul : l&apos;appli le guide et l&apos;aide IA répond à ses questions.</p>

        <Block n="1" title="Ce que vous dites (30 secondes)">
          <blockquote className="rounded-2xl border-l-4 border-[#ff5b1f] bg-white/[.04] p-4 text-[16px] leading-relaxed text-white/90">
            « Votre site, je vous propose de le mettre sur <strong>votre propre compte, à votre nom</strong>. C&apos;est gratuit chez Netlify, un hébergeur très connu.
            Comme ça, il est vraiment à vous et il reste en ligne quoi qu&apos;il arrive. Et chez nous, vous ne payez plus que <strong>{HOSTING.selfYear} par an</strong> au lieu de {HOSTING.year}.
            Ça prend 5 minutes : l&apos;appli vous guide, et si vous bloquez, l&apos;assistant vous répond, même à voix haute. Je vous envoie le lien par SMS. »
          </blockquote>
        </Block>

        <Block n="2" title="Le SMS à lui envoyer">
          <CopyLine text={sms} />
        </Block>

        <Block n="3" title="Les 3 étapes (s'il veut les faire avec vous)">
          <ol className="space-y-3 text-[15px] leading-relaxed text-white/80">
            <li><strong className="text-white">Compte Netlify</strong> : « Touchez Ouvrir Netlify, puis Sign up with Google. S&apos;il pose des questions, touchez Skip. Revenez sur SiteClic. »</li>
            <li><strong className="text-white">Le code</strong> : « Touchez Ouvrir la page des codes, puis New access token. Écrivez SiteClic, choisissez No expiration, puis Generate token et Copy. »</li>
            <li><strong className="text-white">En ligne</strong> : « Revenez sur SiteClic, touchez Coller mon code, cochez la case, puis Mettre mon site en ligne chez moi. Attendez une minute. »</li>
          </ol>
        </Block>

        <Block n="4" title="S'il bloque plus tard">
          <p className="text-[15px] leading-relaxed text-white/80">« Touchez le bouton <strong className="text-white">Je suis bloqué</strong> : l&apos;aide vous répond à l&apos;écrit ou à voix haute. » Vous n&apos;avez pas besoin de répondre vous-même.</p>
        </Block>

        <Block n="5" title="Si on vous pose la question">
          <ul className="space-y-2 text-[15px] leading-relaxed text-white/80">
            <li>• <strong className="text-white">« Je pourrai toujours le modifier ? »</strong> Oui, exactement comme avant, dans SiteClic. Chaque fois qu&apos;il publie, son site se met à jour chez lui.</li>
            <li>• <strong className="text-white">« Et la réservation, l&apos;assistant ? »</strong> Ils continuent de marcher : c&apos;est SiteClic qui s&apos;en occupe.</li>
            <li>• <strong className="text-white">« Et si SiteClic s&apos;arrête ? »</strong> Son site reste en ligne sur son compte. Seules la réservation et l&apos;assistant s&apos;arrêtent.</li>
            <li>• <strong className="text-white">« C&apos;est vraiment gratuit, Netlify ? »</strong> Oui, l&apos;offre de base suffit largement pour un site de commerce.</li>
          </ul>
        </Block>

        <p className="mt-8 rounded-2xl border border-white/10 p-4 text-xs leading-relaxed text-white/50">
          Important : ne créez jamais le compte Netlify à la place du client. C&apos;est son compte, à son nom : c&apos;est lui l&apos;hébergeur de son site (CGV, article 10 bis).
        </p>
      </div>
    </main>
  );
}

function Block({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3 flex items-center gap-3 font-semibold">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#ff5b1f] text-sm font-bold text-onclic">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
