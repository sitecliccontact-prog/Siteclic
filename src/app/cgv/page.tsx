import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/LegalPage";
import { LEGAL, LEGAL_PENDING } from "@/lib/legal";
import { AI_FREE, AI_PLANS, BOOKING_FEE, VIDEO_CREDITS, VIDEO_INCLUDED, VIDEO_PACKS, EDIT_PACKS, EDITS_PER_SITE, HOSTING, OFFERS, OPTIONS, PLAN_OF, PLANS } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Conditions générales de vente · SiteClic",
  description: "Prix, engagement, résiliation, remboursement et propriété de votre site : les conditions de vente de SiteClic.",
  alternates: { canonical: "/cgv" },
};

/* Conditions générales de vente. Les prix viennent de src/lib/pricing.ts et l'identité de l'entreprise de src/lib/legal.ts :
   rien à recopier ici quand un prix ou le SIRET change. Modèle à faire relire par un professionnel avant les premières ventes. */

const pct = `${Math.round(BOOKING_FEE * 100)} %`;
const mail = <a href={`mailto:${LEGAL.email}`} className="text-clic">{LEGAL.email}</a>;

export default function Page() {
  const paidOptions = Object.entries(OPTIONS).filter(([id, o]) => !PLAN_OF[id] && o.price !== "Inclus").map(([, o]) => o);
  return (
    <LegalPage eyebrow="Conditions" title="Conditions générales de vente">
      <Section title="1. Qui vend" id="vendeur">
        <p>Le service SiteClic est vendu par <strong>{LEGAL.company || LEGAL.brand}</strong>{LEGAL.company ? "" : ` (entreprise ${LEGAL_PENDING})`}.</p>
        <p>SIRET : {LEGAL.siret || LEGAL_PENDING}{LEGAL.address && <> · Adresse : {LEGAL.address}</>}</p>
        <p>Contact : {mail}. Dans ces conditions, « SiteClic » désigne ce vendeur, et « le Client » désigne le commerçant ou le professionnel qui utilise le service.</p>
      </Section>

      <Section title="2. À quoi servent ces conditions" id="objet">
        <p>Ces conditions générales de vente (CGV) s&apos;appliquent à toutes les ventes faites par SiteClic : création de sites, hébergement et options. Le service s&apos;adresse aux commerçants, artisans et professionnels pour leur activité.</p>
        <p>Elles valent aussi conditions d&apos;utilisation de l&apos;application. Le Client les accepte en touchant le bouton « J&apos;accepte » à sa première utilisation (et de nouveau à chaque nouvelle version), puis en cochant la case prévue avant chaque paiement. La version acceptée, la date et l&apos;appareil sont enregistrés. Elles priment sur tout autre document du Client.</p>
      </Section>

      <Section title="3. Le service" id="service">
        <p>SiteClic est une application qui permet de créer un site internet avec l&apos;aide d&apos;une intelligence artificielle, de reprendre et améliorer un site existant à partir de son adresse, de le modifier soi-même (en écrivant ou en parlant) et de le mettre en ligne en un bouton.</p>
        <p>Selon les options choisies, le site peut aussi proposer la réservation, la commande à emporter, un assistant de réservation par intelligence artificielle, un agenda en ligne, des cartes cadeaux et d&apos;autres outils décrits dans l&apos;application.</p>
      </Section>

      <Section title="4. Ce qui est gratuit" id="gratuit">
        <p>Créer un compte, créer un site et le regarder en aperçu est gratuit, dans la limite de l&apos;essai gratuit affichée dans l&apos;application. L&apos;aperçu porte la mention « Aperçu SiteClic » : il ne peut être ni mis en ligne ni téléchargé.</p>
        <p>L&apos;essai gratuit est réservé à une seule utilisation par personne. SiteClic peut le refuser ou le suspendre en cas d&apos;abus (comptes multiples, adresses jetables…).</p>
      </Section>

      <Section title="5. Prix" id="prix">
        {OFFERS.map((o) => (
          <p key={o.id}><strong>{o.name} :</strong> {o.price}, {o.unit}, avec environ {EDITS_PER_SITE} modifications par l&apos;IA incluses par site.{o.sites > 1 && ` La formule choisie (hébergement) est due pour chacun des ${o.sites} sites.`}</p>
        ))}
        <p><strong>Formules (garder le site en ligne, avec les options comprises) :</strong> {PLANS.map((p) => `${p.name} ${p.month} par mois ou ${p.year} par an`).join(", ")}, sans engagement. Le Client choisit une seule formule. Chaque formule comprend l&apos;hébergement et les options décrites dans l&apos;application pour cette formule (la formule Pro comprend tout ce qu&apos;il y a dans Hébergement, la formule Premium tout le Pro). Le Client peut changer de formule à tout moment. Si le Client héberge lui-même son site (article 10 bis) : {HOSTING.selfYear} par an pour les services SiteClic de la formule Hébergement.</p>
        <p><strong>Packs de modifications par l&apos;IA (paiement unique) :</strong> {EDIT_PACKS.map((e) => `${e.edits} modifications pour ${e.price}`).join(", ")} ; le dernier pack peut être pris en plusieurs tranches, au même prix par tranche. Elles s&apos;ajoutent à celles comprises avec le site, ne périment pas et ne sont pas remboursables une fois utilisées.</p>
        <p><strong>Assistant IA de réservation (packs de conversations, sans abonnement) :</strong> {AI_PLANS.map((a) => `${a.name} pour ${a.price}`).join(", ")}, payés une fois ; le dernier pack peut être pris en plusieurs tranches, au même prix par tranche. {AI_FREE} conversations sont offertes à chaque site pour essayer. Les conversations achetées ne périment pas et restent attachées au site. Quand il n&apos;en reste plus, le site repasse automatiquement sur le formulaire de réservation classique, sans frais supplémentaires.</p>
        <p><strong>Vidéos d&apos;ouverture par l&apos;IA (Mode cinéma, packs de crédits, sans abonnement) :</strong> {VIDEO_PACKS.map((v) => `${v.name} (${v.credits} crédits) pour ${v.price}`).join(", ")}, payés une fois. Un essai utilise {VIDEO_CREDITS.essai} crédit, une vidéo qualité max {VIDEO_CREDITS.max} crédits. La formule Premium comprend {VIDEO_INCLUDED} crédits par site. Les crédits achetés ne périment pas. Un crédit est utilisé dès que le tournage est lancé, même si le résultat ne plaît pas ; il n&apos;est pas utilisé si le tournage n&apos;a pas pu démarrer.</p>
        <p><strong>Options à part (payées seulement à l&apos;usage) :</strong> {paidOptions.map((o) => `${o.name} (${o.price})`).join(", ")}, et toute autre option affichée dans l&apos;application au moment de son activation (par exemple l&apos;agenda en ligne).</p>
        <p>Les prix sont en euros. {LEGAL.vatNote || "Ils sont indiqués toutes taxes comprises."} Le prix payé est celui affiché au moment de la commande. SiteClic peut changer ses prix pour l&apos;avenir : un changement du prix d&apos;un hébergement ou d&apos;une option en cours est annoncé par e-mail au moins 1 mois avant, et le Client peut arrêter avant qu&apos;il s&apos;applique.</p>
      </Section>

      <Section title="6. Commande et facture" id="commande">
        <p>La commande est faite en ligne, dans l&apos;application : le Client choisit sa formule, coche la case d&apos;acceptation des CGV, puis paie. Il reçoit une confirmation et une facture par e-mail. La commande vaut accord sur le prix et sur ces conditions.</p>
      </Section>

      <Section title="7. Paiement" id="paiement">
        <p>Le paiement se fait par carte bancaire, Apple Pay ou Google Pay, par l&apos;intermédiaire de <strong>Stripe</strong>, prestataire de paiement sécurisé. SiteClic ne voit ni ne conserve jamais les numéros de carte.</p>
        <p>La formule (hébergement et options comprises) et les options à part au mois ou à l&apos;année se renouvellent automatiquement à chaque période, jusqu&apos;à ce que le Client les arrête. Si un paiement échoue, le Client est prévenu et a 15 jours pour mettre sa carte à jour ; passé ce délai, le site peut être retiré d&apos;Internet (il reste dans son espace et peut être remis en ligne).</p>
      </Section>

      <Section title="8. Durée et arrêt par le Client" id="arret-client">
        <p>Le site payé appartient au Client sans limite de durée. L&apos;hébergement et les options sont sans engagement : le Client peut les arrêter à tout moment depuis son espace (« Gérer ma formule »), en un clic.</p>
        <p>L&apos;arrêt prend effet à la fin de la période déjà payée : le site reste en ligne jusque-là, puis il est retiré d&apos;Internet. Il reste dans l&apos;espace du Client, peut être téléchargé (article 11) et remis en ligne plus tard. Le Client peut aussi supprimer son compte et toutes ses données depuis « Mon compte ».</p>
      </Section>

      <Section title="9. Droit de rétractation" id="retractation">
        <p>Le service est destiné aux professionnels, qui ne bénéficient pas du droit de rétractation prévu pour les particuliers.</p>
        <p>Si le Client est malgré tout considéré comme un consommateur, il dispose de 14 jours après le paiement pour se rétracter, en écrivant à {mail}. En demandant que son site soit créé et mis en ligne tout de suite, il accepte que le service commence avant la fin de ce délai et reconnaît perdre ce droit une fois le site mis en ligne. Dans tous les cas, en cas de souci, écrivez-nous : nous cherchons toujours une solution.</p>
      </Section>

      <Section title="10. Hébergement et prestataires" id="hebergement">
        <p>Sauf si le Client choisit d&apos;héberger lui-même son site (article 10 bis), SiteClic fournit l&apos;hébergement des sites en s&apos;appuyant sur des prestataires techniques reconnus : <strong>Vercel Inc.</strong> (mise en ligne des sites), <strong>Supabase</strong> (comptes et données, serveurs dans l&apos;Union européenne), <strong>Stripe</strong> (paiements) et <strong>Anthropic</strong> ou <strong>OpenAI</strong> (intelligence artificielle et voix).</p>
        <p>Le Client n&apos;a aucun contrat à passer avec eux : SiteClic reste son seul interlocuteur et le seul responsable du service vendu. SiteClic peut changer de prestataire, sans frais ni perte pour le Client.</p>
      </Section>

      <Section title="10 bis. Site hébergé par le Client (« Héberger mon site moi-même »)" id="heberger-soi-meme">
        <p>Le Client peut choisir d&apos;héberger lui-même son site, sur un compte qu&apos;il ouvre <strong>à son nom</strong> chez un hébergeur (aujourd&apos;hui <strong>Netlify</strong>, dont l&apos;offre de base est gratuite). L&apos;application le guide pas à pas.</p>
        <p>Dans ce cas, <strong>c&apos;est le Client qui fait héberger son site</strong> : il accepte directement les conditions de cet hébergeur, avec qui il a son propre contrat, et il est l&apos;éditeur et le seul responsable de son site en ligne. SiteClic n&apos;est ni l&apos;hébergeur de ce site, ni partie au contrat entre le Client et cet hébergeur.</p>
        <p>Le Client donne à SiteClic une autorisation d&apos;accès à son compte (un code de connexion, ou la connexion en un bouton), qui sert <strong>uniquement à déposer et mettre à jour son site</strong>. Il peut la retirer à tout moment (bouton « Délier mon compte » dans l&apos;application, ou en supprimant le code chez l&apos;hébergeur). Il garde ses identifiants pour lui et respecte les conditions et limites de son hébergeur.</p>
        <p>La disponibilité du site dépend alors de l&apos;hébergeur choisi par le Client : SiteClic n&apos;est pas responsable de ses interruptions, de ses changements de conditions ou de prix, ni de la fermeture du compte du Client par cet hébergeur.</p>
        <p>Prix des services SiteClic dans ce mode : <strong>{HOSTING.selfYear} par an</strong> (mises à jour du site depuis l&apos;application, réservation, assistant IA, avis, agenda et autres fonctions qui ont besoin des serveurs SiteClic). Les options restent au prix indiqué à l&apos;article 5.</p>
        <p>Si le Client arrête ces services, ou si SiteClic arrête son activité, <strong>le site reste en ligne sur le compte du Client</strong>, tel qu&apos;il était à sa dernière mise à jour : seules les fonctions qui ont besoin des serveurs SiteClic s&apos;arrêtent. Le Client indique dans les mentions légales de son site le nom et les coordonnées de son hébergeur.</p>
      </Section>

      <Section title="11. Votre site vous appartient : téléchargement à tout moment" id="telecharger">
        <p>Les textes, photos, logos, prix et informations fournis par le Client restent sa propriété. Une fois payé, le site créé pour lui (sa mise en page et son contenu) lui appartient et il peut l&apos;utiliser librement, y compris ailleurs que chez SiteClic.</p>
        <p>Le Client peut <strong>télécharger son site en entier à tout moment</strong>, gratuitement, avec le bouton « Télécharger mon site » de son espace : la page du site, ses photos et un fichier avec tout son contenu, dans un fichier .zip lisible par n&apos;importe quel hébergeur ou développeur. Ce droit continue après l&apos;arrêt de l&apos;hébergement.</p>
        <p>Les fonctions qui ont besoin des serveurs SiteClic (réservation, commande, assistant IA, agenda…) ne fonctionnent que sur SiteClic. La marque SiteClic, l&apos;application et ses outils restent la propriété de SiteClic.</p>
      </Section>

      <Section title="12. Si SiteClic arrête le service" id="arret-siteclic">
        <p>Si SiteClic décide d&apos;arrêter son service, il s&apos;engage à :</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>prévenir chaque Client par e-mail au moins 3 mois à l&apos;avance</strong>, en indiquant la date d&apos;arrêt ;</li>
          <li><strong>laisser chaque Client télécharger son site en entier</strong> pendant ces 3 mois (article 11), et l&apos;aider à le transférer chez un autre hébergeur s&apos;il le demande ;</li>
          <li><strong>rembourser la part déjà payée et non utilisée</strong> de l&apos;hébergement et des options, au prorata des jours restants après la date d&apos;arrêt, sur le moyen de paiement utilisé, dans les 30 jours suivant l&apos;arrêt.</li>
        </ul>
        <p>Un site hébergé par le Client lui-même (article 10 bis) reste en ligne sur son propre compte après l&apos;arrêt : seules les fonctions qui ont besoin des serveurs SiteClic s&apos;arrêtent.</p>
        <p>Le prix du site lui-même (paiement unique) n&apos;est pas remboursé, puisque le site reste la propriété du Client et peut être téléchargé.</p>
      </Section>

      <Section title="13. Si SiteClic est vendu ou transmis" id="cession">
        <p>SiteClic peut transmettre son activité, avec les contrats de ses Clients, à une autre entreprise (vente, apport ou reprise de l&apos;activité). Le repreneur doit reprendre ces conditions telles quelles pour les périodes déjà payées, y compris le téléchargement à tout moment et le préavis de 3 mois avant tout arrêt.</p>
        <p>Le Client est prévenu par e-mail au moins 1 mois avant la transmission, avec le nom du repreneur. S&apos;il ne souhaite pas continuer avec lui, il peut arrêter avant la date de transmission : il est alors remboursé de la part payée et non utilisée (au prorata) et peut télécharger son site. Sans réponse de sa part, son contrat continue avec le repreneur, aux mêmes conditions.</p>
      </Section>

      <Section title="14. Paiements des réservations et des commandes" id="paiements-reservations">
        <p>Le Client peut demander à ses propres clients une empreinte bancaire ou un acompte à la réservation, ou un paiement à la commande. Ces paiements passent par <strong>Stripe Connect</strong>, sur un compte Stripe ouvert au nom du Client, et sont versés directement sur son compte bancaire.</p>
        <p>SiteClic prélève une <strong>commission de {pct}</strong> sur chaque somme effectivement encaissée par ce moyen (empreinte prélevée, acompte ou paiement). Les frais de Stripe s&apos;ajoutent selon les tarifs de Stripe. Le Client fixe lui-même ses montants et ses conditions d&apos;annulation : la vente ou la réservation est un contrat entre lui et son propre client, auquel SiteClic n&apos;est pas partie.</p>
      </Section>

      <Section title="15. Intelligence artificielle" id="ia">
        <p>Les textes, images, réponses et modifications proposés par l&apos;intelligence artificielle sont des propositions. Le Client les vérifie avant de mettre son site en ligne, en particulier les prix, horaires, allergènes et informations légales.</p>
        <p>L&apos;assistant de réservation (par écrit ou à la voix) est une intelligence artificielle. Les boutons qui l&apos;ouvrent indiquent clairement qu&apos;il s&apos;agit d&apos;une IA (par exemple « Réserver en parlant à l&apos;IA »), pour que les visiteurs sachent qu&apos;ils ne parlent pas à une personne. Il répond à partir des informations données par le Client. SiteClic fait son possible pour qu&apos;il soit juste, sans pouvoir garantir l&apos;absence d&apos;erreur : il peut mal comprendre, se tromper de date, d&apos;heure ou de nombre de personnes, ou ne pas enregistrer une demande.</p>
        <p><strong>Durée des appels avec l&apos;IA :</strong> pour garder un prix bas, un appel vocal avec l&apos;assistant de réservation dure <strong>3 minutes au maximum</strong>. Vers la fin, l&apos;assistant prévient la personne et termine la réservation ; au bout de 3 minutes, l&apos;appel s&apos;arrête tout seul. Le standard téléphonique IA s&apos;arrête lui aussi après une douzaine d&apos;échanges. Une réservation prend en général 1 à 2 minutes. Le Client accepte cette limite et sait qu&apos;un appel coupé peut ne pas aboutir à une réservation.</p>
        <p><strong>Demandes à rappeler :</strong> quand l&apos;assistant n&apos;arrive pas à enregistrer une réservation, ou qu&apos;un appel se termine sans réponse, il dit à la personne que l&apos;équipe va la rappeler. SiteClic prévient alors le Client (notification et e-mail « À rappeler » avec le numéro et la demande) et, quand c&apos;est possible, garde la demande dans ses réservations. Le Client s&apos;engage à rappeler ces personnes.</p>
        <p>Le Client reste seul responsable de l&apos;accueil de ses propres clients. Il consulte régulièrement ses réservations dans son espace, confirme celles qui doivent l&apos;être et garde un autre moyen d&apos;être joint (téléphone). SiteClic n&apos;est pas responsable d&apos;une réservation manquée, en double, mal notée ou non reçue, d&apos;une table vide, d&apos;un surbooking ou d&apos;un client mécontent.</p>
      </Section>

      <Section title="16. Engagements du Client" id="client">
        <p>Le Client est responsable de ce qu&apos;il publie sur son site. Il garantit avoir le droit d&apos;utiliser les textes, photos, logos et marques qu&apos;il y met, que ses informations sont exactes (prix, horaires, allergènes, mentions obligatoires) et que son activité est légale.</p>
        <p>Si un de ses propres clients ou un tiers réclame quelque chose à SiteClic à cause du site, des réservations ou des informations du Client, le Client s&apos;engage à prendre en charge cette réclamation et ses frais, sauf si elle vient d&apos;une faute de SiteClic.</p>
        <p>Il s&apos;engage à ne pas utiliser SiteClic pour des contenus illicites, trompeurs ou choquants, ni à essayer de détourner l&apos;application. En cas de manquement grave, SiteClic peut retirer le contenu en cause ou suspendre le compte, après avoir prévenu le Client sauf urgence.</p>
      </Section>

      <Section title="17. Disponibilité et responsabilité" id="responsabilite">
        <p>SiteClic fait tout son possible pour que les sites restent en ligne en permanence. Des interruptions courtes peuvent arriver (maintenance, panne d&apos;un prestataire) ; SiteClic les limite au maximum.</p>
        <p>Le service est fourni tel quel, avec une obligation de moyens (et non de résultat). SiteClic n&apos;est responsable que des dommages directs causés par sa faute prouvée. Sa responsabilité, toutes causes confondues, est limitée au montant payé par le Client à SiteClic au cours des 12 derniers mois. Il n&apos;est pas responsable des pertes indirectes (chiffre d&apos;affaires, réservations ou clients perdus, image…), des erreurs de l&apos;intelligence artificielle que le Client pouvait vérifier, des pannes de ses prestataires (article 10), ni des contenus publiés par le Client.</p>
        <p>Ces limites ne s&apos;appliquent pas en cas de faute lourde ou intentionnelle, ni lorsque la loi interdit de limiter la responsabilité.</p>
      </Section>

      <Section title="18. Données personnelles" id="donnees">
        <p>Les données du Client sont traitées comme expliqué dans la page <Link href="/confidentialite" className="text-clic">Confidentialité</Link>. Pour les données des visiteurs du site du Client (réservations, commandes, inscrits), le Client est responsable de leur traitement et SiteClic agit pour son compte, uniquement pour faire fonctionner le service, avec les mêmes garanties de sécurité.</p>
        <p><strong>Sécurité :</strong> chaque Client n&apos;a accès qu&apos;à ses propres données (règles d&apos;accès vérifiées par la base de données elle-même), les échanges sont chiffrés (https) et les réservations sont effacées automatiquement 1 an après leur date. En cas de fuite de données touchant le Client ou ses visiteurs, SiteClic le prévient sans délai, et au plus tard dans les 72 heures, avec les informations utiles pour ses propres démarches.</p>
      </Section>

      <Section title="19. Modification des conditions" id="modification">
        <p>SiteClic peut faire évoluer ces conditions. Le Client est prévenu par e-mail au moins 1 mois avant qu&apos;une nouvelle version s&apos;applique à son hébergement ou à ses options en cours ; s&apos;il la refuse, il peut arrêter avant cette date, avec remboursement de la part payée et non utilisée. Les commandes déjà payées restent soumises à la version acceptée lors du paiement.</p>
      </Section>

      <Section title="20. Signaler un problème et réclamations" id="reclamations">
        <p>Le Client signale un problème depuis son espace (bouton <strong>« Signaler un problème »</strong> sur « Mes sites » ou dans l&apos;Aide) ou par e-mail à {mail}. Il reçoit aussitôt un accusé de réception avec un numéro de suivi.</p>
        <p><strong>SiteClic répond sous 48 heures ouvrées</strong> au plus tard (du lundi au vendredi, hors jours fériés), avec un diagnostic ou une première solution.</p>
        <p>Si le problème vient de SiteClic, SiteClic le corrige le plus vite possible. Si le site du Client ou une option payée reste inutilisable par la faute de SiteClic <strong>plus de 72 heures d&apos;affilée</strong> après le signalement, le Client peut demander, à son choix, le <strong>remboursement au prorata</strong> de la période d&apos;indisponibilité (hébergement ou option concernée) ou un mois offert. C&apos;est la compensation due pour cette panne, dans les limites de l&apos;article 17.</p>
        <p>Pour trouver la cause d&apos;une panne, SiteClic note automatiquement les erreurs techniques (page, type d&apos;appareil, message d&apos;erreur), jamais les mots de passe ni les moyens de paiement. Ces notes sont effacées au bout de 90 jours.</p>
      </Section>

      <Section title="21. Litiges" id="litiges">
        <p>Ces conditions sont soumises au droit français. En cas de désaccord, écrivez d&apos;abord à {mail} : nous cherchons une solution amiable dans les 30 jours.</p>
        {LEGAL.mediator && <p>Un Client consommateur peut aussi saisir gratuitement le médiateur de la consommation : {LEGAL.mediator}.</p>}
        <p>À défaut d&apos;accord, et si le Client est un professionnel, le litige sera porté devant le tribunal compétent {LEGAL.court ? `de ${LEGAL.court}` : "du lieu du siège de SiteClic"}.</p>
      </Section>

      <Section title="22. Contact" id="contact">
        <p>Pour toute question : {mail}</p>
      </Section>
    </LegalPage>
  );
}
