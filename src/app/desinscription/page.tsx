import type { Metadata } from "next";

export const metadata: Metadata = { title: "Se désinscrire", robots: { index: false } };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function Unsubscribe({ searchParams }: Props) {
  const q = await searchParams;
  const done = q.fait;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold tracking-tight">Site<span className="text-clic">Clic</span></p>
      {done === "oui" ? (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">C&apos;est fait.</h1>
          <p className="mt-3 text-muted">Vous ne recevrez plus d&apos;e-mails de ce commerce. Merci et à bientôt !</p>
        </>
      ) : done ? (
        <>
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Désolé, ça n&apos;a pas marché.</h1>
          <p className="mt-3 text-muted">{done === "lien" ? "Ce lien n'est pas complet. Utilisez le lien du dernier e-mail reçu." : "Réessayez dans quelques minutes, ou écrivez à siteclic.contact@gmail.com : nous vous retirons à la main."}</p>
        </>
      ) : (
        <form method="post" action="/api/desinscription">
          <h1 className="mt-6 text-3xl font-semibold tracking-tight">Ne plus recevoir d&apos;e-mails ?</h1>
          {q.e && q.t ? (
            <>
              <p className="mt-3 text-muted">Adresse : <strong className="text-ink">{q.e}</strong>. Vous ne recevrez plus les e-mails de ce commerce (anniversaire, « vous nous manquez », rappels, nouvelles).</p>
              <input type="hidden" name="e" value={q.e} />
            </>
          ) : (
            <>
              <p className="mt-3 text-muted">Écrivez l&apos;adresse e-mail qui reçoit les messages de ce commerce. Vous ne recevrez plus ses e-mails (nouvelles, anniversaire, rappels).</p>
              <input type="email" name="e" required autoComplete="email" placeholder="votre@adresse.fr" className="mt-4 w-full rounded-2xl border border-line bg-card px-4 py-3 text-ink" />
            </>
          )}
          <input type="hidden" name="s" value={q.s ?? ""} />
          <input type="hidden" name="t" value={q.t ?? ""} />
          <button type="submit" className="mt-6 w-full rounded-full bg-clic px-6 py-4 font-semibold text-onclic">Me désinscrire</button>
        </form>
      )}
    </main>
  );
}
