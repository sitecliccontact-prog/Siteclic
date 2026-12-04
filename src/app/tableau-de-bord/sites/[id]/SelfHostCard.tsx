import Link from "next/link";
import { HOSTING } from "@/lib/pricing";

/** Carte « Héberger mon site moi-même » (éditeur, onglet « Modifier moi-même »). */
export function SelfHostCard({ id }: { id: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">Héberger mon site moi-même</p>
        <span className="shrink-0 rounded-full bg-clic/15 px-2.5 py-1 text-xs font-medium text-clic">{HOSTING.selfYear} / an</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Votre site sur votre propre compte Netlify gratuit, à votre nom. Il reste en ligne même sans SiteClic, et vous continuez à le modifier ici.
        Un guide vous accompagne pas à pas (3 étapes, environ 5 minutes).
      </p>
      <Link href={`/tableau-de-bord/sites/${id}/heberger`}
        className="mt-3 block w-full rounded-full border border-line py-2.5 text-center text-sm font-medium hover:border-clic">
        Commencer
      </Link>
    </div>
  );
}
