import type { Metadata } from "next";
import { trialPassMode } from "@/lib/billing/trial-pass";
import { AuthForm } from "../AuthForm";

export const metadata: Metadata = {
  title: "Créer mon compte · SiteClic",
  description: "Créez votre compte SiteClic : le site de votre commerce est prêt en quelques minutes, et l'aperçu est gratuit.",
  alternates: { canonical: "/inscription" },
};

export default function Page() {
  return (
    <div className="rise">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Créons votre site</h1>
      <p className="mb-8 mt-2 text-muted">
        Créez votre compte. Votre site sera prêt en quelques minutes{trialPassMode() ? <>, et l&apos;aperçu est gratuit</> : null}.
        {!trialPassMode() && (
          <span className="mt-3 block text-sm"><b className="font-medium text-ink">Gratuit :</b> créer votre site et le voir.<br /><b className="font-medium text-ink">Payant :</b> le mettre en ligne (20 €, puis l&apos;hébergement).</span>
        )}
      </p>
      <AuthForm mode="inscription" />
    </div>
  );
}
