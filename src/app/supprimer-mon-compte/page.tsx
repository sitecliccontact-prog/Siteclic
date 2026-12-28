import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Supprimer mon compte · SiteClic", description: "Comment supprimer votre compte SiteClic et toutes vos données." };

/* Page publique demandée par Google Play et l'App Store : explique comment supprimer son compte. */
export default function Page() {
  return (
    <LegalPage eyebrow="Vos données" title="Supprimer mon compte">
      <Section title="Depuis l'application, en 30 secondes">
        <p>1. Connectez-vous à SiteClic.</p>
        <p>2. Sur l&apos;écran <strong>Mes sites</strong>, appuyez sur <strong>Mon compte</strong> en haut.</p>
        <p>3. Tout en bas, appuyez sur <strong>Supprimer mon compte</strong>, écrivez SUPPRIMER, puis confirmez.</p>
        <p>
          <Link href="/tableau-de-bord/compte#supprimer" className="mt-2 inline-flex rounded-full bg-clic px-5 py-2.5 font-medium text-onclic">Aller à Mon compte</Link>
        </p>
      </Section>
      <Section title="Ce qui est effacé">
        <p>Votre compte, vos sites (retirés d&apos;Internet), vos photos et vidéos, les réservations, commandes, rendez-vous, inscrits et candidatures reçus. Votre abonnement est arrêté immédiatement.</p>
        <p>Seules les factures sont conservées par notre prestataire de paiement (Stripe), pendant 10 ans, comme l&apos;exige la loi.</p>
      </Section>
      <Section title="Vous ne pouvez plus vous connecter ?">
        <p>Écrivez-nous depuis l&apos;adresse de votre compte à <a href={`mailto:${LEGAL.email}?subject=Supprimer%20mon%20compte`} className="text-clic">{LEGAL.email}</a>. Nous supprimons tout sous 7 jours.</p>
      </Section>
    </LegalPage>
  );
}
