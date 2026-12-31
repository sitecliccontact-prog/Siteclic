import type { Metadata } from "next";
import { newsletterConfirmValid } from "@/lib/newsletter-confirm";
import { getPublishedSite } from "@/lib/site/published";
import { publicPath } from "@/lib/site/slug";

export const metadata: Metadata = { title: "Confirmer mon inscription", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const FAILED: Record<string, string> = {
  lien: "Ce lien n'est plus valable ou n'est pas complet. Inscrivez-vous à nouveau sur le site du commerce pour en recevoir un autre.",
  ferme: "Ce commerce ne prend plus d'inscriptions pour le moment.",
  erreur: "Réessayez dans quelques minutes en touchant de nouveau le bouton reçu par e-mail.",
};

export default async function ConfirmNewsletter({ searchParams }: Props) {
  const q = await searchParams;
  const get = (k: string) => (typeof q[k] === "string" ? q[k] : "");
  const e = get("e"), s = get("s"), x = get("x"), t = get("t");
  const done = get("fait") || (newsletterConfirmValid(e, s, x, t) ? "" : "lien");
  const site = await getPublishedSite(s);
  const brand = site?.content.brand.name || "ce commerce";
  const title = "mt-6 text-3xl font-semibold tracking-tight";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold tracking-tight">{site ? brand : <>Site<span className="text-clic">Clic</span></>}</p>
      {done === "oui" ? (
        <>
          <h1 className={title}>Inscription confirmée.</h1>
          <p className="mt-3 text-muted">Vous recevrez les nouvelles de {brand} par e-mail. Merci et à bientôt !</p>
        </>
      ) : done ? (
        <>
          <h1 className={title}>Désolé, ça n&apos;a pas marché.</h1>
          <p className="mt-3 text-muted">{FAILED[done] ?? FAILED.erreur}</p>
        </>
      ) : (
        <form method="post" action="/api/newsletter/confirmer">
          <h1 className={title}>Recevoir les nouvelles de {brand} ?</h1>
          <p className="mt-3 text-muted">Adresse : <strong className="break-words text-ink">{e}</strong>. Vous pourrez vous désinscrire à tout moment.</p>
          {Object.entries({ e, s, x, t }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <button type="submit" className="mt-6 w-full rounded-full bg-clic px-6 py-4 font-semibold text-onclic">Je confirme mon inscription</button>
        </form>
      )}
      {done && site?.available && <a href={publicPath(s)} className="mt-6 w-full rounded-full border border-line px-6 py-4 text-center font-semibold">Retour au site</a>}
    </main>
  );
}
