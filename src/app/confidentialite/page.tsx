import type { Metadata } from "next";
import { LegalPage, Section } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Confidentialité · SiteClic",
  description: "Quelles données SiteClic garde, pourquoi, combien de temps, et comment les faire effacer.",
  alternates: { canonical: "/confidentialite" },
};

export default function Page() {
  return (
    <LegalPage eyebrow="Vos données" title="Politique de confidentialité">
      <Section title="En bref">
        <p>Nous collectons le strict nécessaire pour faire fonctionner SiteClic. Nous ne vendons aucune donnée et n&apos;affichons aucune publicité.</p>
      </Section>
      <Section title="Commerçants (utilisateurs de l'application)">
        <p><strong>Données :</strong> adresse e-mail, nom du commerce, contenu de vos sites (textes, photos), historique d&apos;utilisation de l&apos;IA.</p>
        <p><strong>Pourquoi :</strong> créer et faire fonctionner votre compte et vos sites, éviter les abus de l&apos;essai gratuit, vous facturer.</p>
        <p><strong>E-mails :</strong> nous vous écrivons pour votre compte (bienvenue, nouvelle réservation ou commande, bilan du lundi). Vous pouvez couper ces e-mails dans <strong>Mon compte</strong>.</p>
        <p><strong>Paiements :</strong> traités par Stripe. Nous ne voyons jamais votre numéro de carte.</p>
        <p><strong>Intelligence artificielle :</strong> vos demandes de modification et les textes de votre site sont envoyés à notre fournisseur d&apos;IA (Anthropic) uniquement pour produire la réponse. La voix de l&apos;assistant et la dictée passent par OpenAI, les vidéos créées par l&apos;IA par fal.ai. Ces données ne servent pas à entraîner leurs modèles.</p>
        <p><strong>Micro :</strong> le micro n&apos;est utilisé que lorsque vous appuyez sur le bouton pour parler à l&apos;IA. Rien n&apos;est enregistré en dehors de ce moment.</p>
        <p><strong>Notifications :</strong> si vous les acceptez, nous vous prévenons d&apos;une nouvelle réservation ou commande. Vous pouvez les couper à tout moment dans les réglages de votre téléphone.</p>
      </Section>
      <Section title="Visiteurs des pages de SiteClic">
        <p><strong>Mesure de fréquentation :</strong> sur nos pages publiques (accueil, exemples, inscription, connexion, tarifs), nous comptons les pages vues, les boutons utilisés, le type d&apos;appareil et le pays, pour savoir ce qu&apos;il faut améliorer. Nous utilisons PostHog, avec des serveurs dans l&apos;Union européenne. Aucun cookie n&apos;est déposé pour cela, votre adresse IP n&apos;est pas conservée et votre écran n&apos;est jamais filmé. Ces chiffres sont gardés 1 an.</p>
        <p>Votre tableau de bord et les sites des commerçants ne sont pas concernés.</p>
      </Section>
      <Section title="Visiteurs des sites des commerçants">
        <p><strong>Réservations, commandes, rendez-vous, candidatures, newsletter :</strong> le nom, le téléphone (et l&apos;e-mail si vous le donnez) sont transmis au commerçant concerné, qui en est responsable. Ils ne servent qu&apos;à traiter votre demande.</p>
        <p><strong>Statistiques :</strong> nous comptons les visites sans cookie publicitaire ni donnée personnelle.</p>
      </Section>
      <Section title="Où sont gardées les données">
        <p>Comptes et sites : Supabase (serveurs dans l&apos;Union européenne). Hébergement des pages : Vercel. Paiements : Stripe. E-mails : Google (Gmail). Mesure de fréquentation de nos pages publiques : PostHog (serveurs dans l&apos;Union européenne). Ces prestataires agissent pour notre compte et sont liés par des engagements de protection des données (clauses contractuelles types de la Commission européenne quand les données sortent de l&apos;Union européenne).</p>
        <p>Les données circulent toujours de façon chiffrée (https). L&apos;appli Android et le site utilisent exactement les mêmes règles.</p>
      </Section>
      <Section title="Durée de conservation">
        <p>Les données d&apos;un compte sont gardées tant que le compte existe. Vous pouvez supprimer votre compte et tout ce qu&apos;il contient à tout moment, vous-même, depuis <strong>Mes sites → Mon compte → Supprimer mon compte</strong> (voir <a href="/supprimer-mon-compte" className="text-clic">la marche à suivre</a>). Les factures sont conservées 10 ans chez notre prestataire de paiement, comme l&apos;exige la loi.</p>
        <p>Les réservations et rendez-vous des visiteurs sont effacés automatiquement 1 an après leur date. Les notes techniques d&apos;erreurs (page, type d&apos;appareil, message d&apos;erreur) sont effacées au bout de 90 jours, et les messages « Signaler un problème » au bout de 2 ans.</p>
      </Section>
      <Section title="Vos droits">
        <p>Vous pouvez télécharger toutes vos données depuis <strong>Mon compte → Télécharger mes données</strong>. Vous pouvez aussi consulter, corriger ou supprimer vos données, ou vous opposer à leur utilisation, en écrivant à <a href={`mailto:${LEGAL.email}`} className="text-clic">{LEGAL.email}</a>. Vous pouvez aussi saisir la CNIL (cnil.fr).</p>
      </Section>
    </LegalPage>
  );
}
