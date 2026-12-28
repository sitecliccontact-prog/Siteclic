import Link from "next/link";
import { TrialPassButton } from "@/components/BillingButtons";
import type { Blocked } from "@/lib/site/limits";

/** Jury-500 n°74 : dès la 1re étape (créer, importer, photo), on dit qu'il ne reste plus de création gratuite. */
export function CreationBlocked({ blocked, retour }: { blocked: Blocked; retour: string }) {
  return (
          <div className="rise mx-auto max-w-md rounded-3xl border border-line bg-card p-7">
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-clic">Créer un site</p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{blocked.pass ? "Essayez SiteClic pour 1 €." : blocked.subscribe ? "Il ne vous reste plus de création." : "Un instant, ça bloque."}</h1>
            <p className="mt-3 leading-relaxed text-muted">{blocked.message}</p>
            {blocked.pass && <div className="mt-6"><TrialPassButton retour={retour} /></div>}
            <div className="mt-6 flex flex-wrap gap-3">
              {blocked.subscribe && (
                <Link href={`/abonnement?retour=${retour}`} className={blocked.pass ? "rounded-full border border-line px-5 py-3 font-medium" : "rounded-full bg-clic px-5 py-3 font-medium text-onclic"}>Voir les tarifs</Link>
              )}
              <Link href="/tableau-de-bord" className="rounded-full border border-line px-5 py-3 font-medium">Mes sites</Link>
            </div>
          </div>
  );
}
