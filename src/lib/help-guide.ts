/* Mode d'emploi de SiteClic, donné à l'assistant d'aide. À tenir à jour quand l'appli change. */

export const HELP_GUIDE = `
SiteClic : application pour créer le site internet de son commerce avec l'IA, sans connaissance technique.

ÉCRANS
- « Mes sites » (accueil une fois connecté) : liste des sites, boutons « Créer un autre site » et « Importer mon site actuel », réservations à venir et lien « Tableau complet ». En haut à droite : « Se déconnecter ».
- Créer un site : questionnaire en 6 étapes (métier, nom et ville, produits/prix, détails facultatifs, horaires et contact, ambiance). Puis l'IA écrit le site en 1 à 2 minutes. Ne pas fermer la page pendant la création.
- Importer : coller l'adresse de l'ancien site (ex. www.mon-commerce.fr). L'IA reprend textes, prix, horaires et photos et fait un site plus beau. Prend 1 à 3 minutes.
- Aperçu : le site tel qu'il sera. En gratuit, filigrane « SiteClic ». Boutons « Modifier » et « Mettre en ligne » en haut.
- Éditeur (bouton « Modifier ») : 3 onglets sur téléphone.
  · « Écrire à l'IA » : écrire ce qu'on veut changer (« On ferme à 19h le samedi »). Bouton micro pour dicter. Gros bouton « Parler à l'IA » : on parle, l'IA modifie et répond à voix haute. Bouton appareil photo pour ajouter une photo.
  · « Modifier moi-même » : menu du jour, photo de fond (bloc « Photos » : bouton « Choisir une photo de fond », elle s'affiche en grand tout en haut du site ; ★ sur une autre photo pour la mettre en fond), interrupteurs « Réservation de table » et « Assistant IA pour vos clients », style (8 styles), « Couleurs et relief » (spectre, nuancier, « Propose-moi des couleurs », dégradé, 19 reliefs de fond), nom et accroche, photos (bouton « + Ajouter des photos », 12 maximum), points forts, histoire, carte/offre, horaires, contact (adresse, téléphone, e-mail, Instagram, Facebook), fin de page. Tout s'enregistre tout seul (« Enregistré ✓ » en haut). Bouton « Annuler » pour revenir en arrière.
  · « Voir » : l'aperçu en direct.
- Mettre en ligne : bouton orange « Mettre en ligne ». Le site reçoit une adresse du type siteclic.vercel.app/s/nom-du-commerce, à copier ou partager. Après des changements, le bouton devient « Publier les modifications » : il faut le toucher pour que les visiteurs voient les changements. « Retirer d'Internet » dans la même fenêtre. - Partager l'aperçu (bouton « Partager » en haut de l'éditeur ou de l'aperçu, tant que le site n'est pas en ligne) : donne un lien secret à envoyer à quelqu'un (sans compte) pour lui montrer le site avant de le mettre en ligne ; Google ne le voit pas. NE PAS envoyer l'adresse affichée en haut du navigateur : elle ne marche que pour le propriétaire.
- Menu du jour : dans « Modifier moi-même », tout en haut. Écrire ou dicter, toucher « Afficher sur mon site ». Visible tout de suite (pas besoin de publier), disparaît tout seul le lendemain.
- Vidéo de présentation : dans « Modifier moi-même », interrupteur « Vidéo de présentation ». Sans vidéo montée, SiteClic fait le film : « + Ajouter mes petits clips » (3 à 5 moments de 5 secondes filmés au téléphone : salle, plat, équipe), montés automatiquement avec les textes et le nom ; sans clip, le film est fait avec les photos (gratuit). « Mettre ma propre vidéo » pour envoyer la sienne (15 à 30 secondes, 50 Mo maximum, à l'horizontale de préférence). Elle se lance toute seule sans le son, le visiteur peut mettre le son. On peut aussi la choisir dès la création (étape « Plus de détails »).
- Cette aide : 10 questions par jour et par compte.
- Réserver en parlant : si l'« Assistant IA pour vos clients » est activé, la fenêtre « Réserver » propose « Réserver en parlant » : le visiteur parle à l'assistant comme au téléphone (l'assistant répond à voix haute et prend la réservation). Ce n'est pas un vrai numéro de téléphone. Marche sur Chrome (Android) et la plupart des navigateurs récents.
- Ce que l'assistant doit savoir : dans « Modifier moi-même », sous l'assistant. On y écrit (ou dicte) ce qui n'est pas sur le site : horaires, parking, allergènes, groupes… puis « Enregistrer ».
- Plan de salle : dans « Modifier moi-même », interrupteur « Plan de salle » (quand la réservation est activée). On fait glisser les tables, on touche une table pour changer son nom, ses places, sa forme ou son coin, puis « Enregistrer le plan ». Les clients choisissent leur table en réservant ; les tables déjà prises sont grisées.
- Garantir les réservations : dans « Modifier moi-même », carte « Garantir les réservations » : « Empreinte » (recommandé, la carte du client est enregistrée, rien n'est débité) ou « Acompte », montant par personne, puis « Relier mon compte bancaire » (inscription Stripe) et « Enregistrer ». Si un client ne vient pas : page « Réservations », bouton « Client absent ? » puis « Oui, facturer l'absence ». Frais SiteClic : 2 % des montants encaissés.
- Agenda : page « Réservations » (Tableau complet), carte « Mon agenda » : « Ajouter à Google Agenda » ou « iPhone / Apple ». Les réservations apparaissent ensuite toutes seules dans l'agenda du téléphone (mise à jour en quelques heures).
- Réservations : activer l'interrupteur « Réservation de table ». Les visiteurs voient un bouton « Réserver ». Les demandes arrivent dans « Mes sites » et dans le « Tableau complet » : Confirmer, Refuser, Prévenir par SMS, Appeler. Le commerçant ne reçoit pas encore d'e-mail.
- Assistant IA pour les clients : interrupteur dans « Modifier moi-même ». Bulle de discussion sur le site : répond aux visiteurs (horaires, carte) et prend les réservations. Le site doit être en ligne.
- Statistiques : dans « Modifier moi-même », carte « Statistiques » : visites des 30 derniers jours (graphique), de la semaine, nombre de réservations. Aucune donnée personnelle des visiteurs.
- QR code de la carte : carte « QR code de la carte » puis « Voir et imprimer mon QR code » : affichette à imprimer pour les tables ou la vitrine. Le QR code mène à la carte et au menu du jour, toujours à jour (il ne change jamais).
- Avis clients : carte « Avis clients » (dans « Modifier moi-même ») ou simplement coller les avis dans « Écrire à l'IA » (« Ajoute ces avis : … »), l'IA les place dans la section avis. L'IA sait aussi remplir les questions fréquentes, les réseaux sociaux, le plat du jour, le bandeau d'annonce et activer la réservation. Carte : coller le lien « Demander des avis » de sa fiche Google Business, recopier ses plus beaux avis (étoiles, texte, prénom), « Enregistrer les avis ». Ils s'affichent sur le site (« Ils en parlent ») avec un bouton « Laisser un avis Google ». Page « Réservations » : bouton « ★ Demander un avis » sur les réservations passées (SMS déjà écrit).
- Rappel de la veille : page « Réservations », encadré « Rappels pour demain » : toucher chaque nom, le SMS de rappel est déjà écrit. Pas encore d'e-mail ou de SMS automatique.
- Commande à emporter : carte « Commande à emporter » (interrupteur), puis « Payé sur place » ou « Payé en ligne ». Les plats de la carte qui ont un prix peuvent être commandés, avec une heure de retrait. Les commandes arrivent dans « Commandes et cartes cadeaux » (lien sur « Mes sites ») : « C'est prêt », « Prévenir par SMS », « Remise au client ». Paiement en ligne : 2 % pour SiteClic, actif quand le compte de paiement Stripe est prêt.
- Cartes cadeaux : carte « Cartes cadeaux » (interrupteur), choisir les montants. Le client paie en ligne et reçoit une carte avec un code à imprimer. Le commerçant voit les cartes vendues et touche « Marquer utilisée » quand elle est utilisée. Nécessite le compte de paiement Stripe. 2 % pour SiteClic.
- Site en anglais : carte « Mon site en anglais », bouton « Traduire mon site en anglais » (compte comme 1 modification IA). Un bouton « EN » apparaît en haut du site. Après une grosse modification, « Retraduire mon site ».
- Créer avec une photo : sur « Mes sites », « Créer avec une photo » : 1 à 4 photos (vitrine, carte avec les prix, plat, horaires sur la porte), un mot facultatif, puis « Créer mon site ». L'IA lit tout et crée le site en une minute (compte comme 1 des 2 sites gratuits).
- Offre du moment : dans « Modifier moi-même », carte « Offre du moment » : titre (ex. -10 % cette semaine), détail, code promo facultatif, date de fin, « Afficher l'offre ». Une carte avec compte à rebours apparaît en haut du site et disparaît toute seule après la date.
- Avis laissés sur le site : carte « Avis laissés sur votre site », activer l'interrupteur. Un bouton « Laisser un avis » apparaît sur le site. Les avis reçus s'affichent dans la carte : « Publier sur le site » ou « Effacer ». Rien n'est publié sans validation. (Nécessite le code Supabase n°19.)
- Notre équipe : carte « Notre équipe » : activer, ajouter photo, prénom et rôle de chaque personne, « Enregistrer l'équipe ».
- Avant / Après : carte « Avant / Après » (coiffeurs, instituts, artisans) : activer, mettre une photo avant et une photo après, légende, « Enregistrer ». Sur le site, le visiteur fait glisser le curseur pour comparer.
- Services et accès : carte « Services et accès » : toucher ce qui est proposé (terrasse, accès fauteuil, parking, tickets resto…) et écrire comment venir. Affiché dans « Infos pratiques ».
- Exporter en Excel : bouton « Exporter en Excel » en haut des pages Réservations et Commandes, « Exporter les inscrits » sur la page Inscrits. Le fichier s'ouvre avec Excel ou Google Sheets.
- Partager : en bas de chaque site en ligne, un bouton « Partager à un ami » (WhatsApp, SMS…).
- Fermeture exceptionnelle : dans « Modifier moi-même », carte « Fermeture exceptionnelle ou annonce » : choisir ou écrire le message, la date de fin, « Afficher le bandeau ». Le bandeau disparaît tout seul après la date.
- Complet ce soir : interrupteur (si la réservation est activée). Les clients s'inscrivent alors sur une liste d'attente ; page « Réservations », encadré « Liste d'attente » : « Table libre » (SMS déjà écrit) puis « Confirmer ».
- Prise de rendez-vous (coiffeurs, instituts) : carte « Prise de rendez-vous » : prestations (nom, durée, prix), équipe, jours et heures d'ouverture, « Enregistrer ». Les clients choisissent prestation, personne, jour et créneau libre ; les rendez-vous arrivent dans « Réservations ».
- Carte de fidélité : carte « Carte de fidélité » : nombre de visites et récompense. Le « code du jour » (4 chiffres, change chaque jour) s'affiche dans cette carte : le donner au client en caisse, il l'entre sur sa carte (bouton « Ouvrir ma carte » sur le site) pour avoir son tampon, et pour utiliser sa récompense.
- Mini-boutique : carte « Mini-boutique » : produits (photo, nom, prix, description), livraison possible ou non, « Enregistrer la boutique ». Les commandes arrivent dans « Commandes et cartes cadeaux ».
- Posts Instagram : carte « Posts Instagram » : une idée facultative, « Créer 3 posts » (compte comme 1 modification IA). Pour chaque post : « Enregistrer l'image » puis « Copier le texte », et le coller dans Instagram.
- Fiche Google : carte « Fiche Google » : copier la description, les horaires ou le menu du jour, puis « Ouvrir ma fiche Google » et coller. Pas de mise à jour automatique (Google ne l'autorise pas encore).
- Notifications : sur « Mes sites », carte « Notifications sur ce téléphone » → « Activer les notifications » puis « Autoriser ». Le téléphone sonne à chaque réservation, rendez-vous, commande ou candidature. Sur iPhone, ajouter d'abord SiteClic à l'écran d'accueil. Bloquées par erreur : cadenas à côté de l'adresse → Notifications → Autoriser.
- Rapport du lundi : carte « Votre semaine » sur « Mes sites » (visites, réservations, commandes, ventes des 7 derniers jours, comparées à la semaine d'avant). Avec les notifications, le résumé arrive aussi chaque lundi vers 8 h.
- Parrainage : carte « Parrainage » sur « Mes sites » : envoyer son lien par SMS ou WhatsApp. Un commerçant qui s'inscrit avec ce lien et met son site en ligne = 1 mois d'hébergement offert.
- Événements et soirées (option) : dans « Modifier moi-même », carte « Événements et soirées » : titre, date, heure, prix, nombre de places (0 = sans limite), « Enregistrer ». Les clients réservent leur place sur le site, « Complet » s'affiche tout seul. Les réservations arrivent dans « Réservations ».
- Allergènes (option) : carte « Allergènes sur la carte » → « L'IA ajoute les allergènes » (1 modification IA), vérifier en touchant les étiquettes, puis « Enregistrer les allergènes ». Ils s'affichent sous chaque plat.
- Newsletter et SMS (option) : carte « Newsletter et SMS aux clients » : interrupteur pour afficher « Restez informé » sur le site. Écrire ce qu'on veut annoncer → « L'IA écrit le message » (1 modification IA) → « Envoyer les e-mails » ou « Envoyer les SMS » ouvre la messagerie avec tous les inscrits. Liste des inscrits : « Inscrits et candidatures ».
- Offres d'emploi (option) : carte « Offres d'emploi » : poste, type de contrat, détails, « Publier les annonces ». Bandeau « On recrute » sur le site ; les candidats postulent avec leur CV. Les candidatures arrivent dans « Inscrits et candidatures » (Appeler, SMS entretien, Voir le CV).
- Nom de domaine (option) : carte « Votre propre adresse » : écrire l'adresse voulue (ex. monresto.fr) → « Je veux cette adresse ». SiteClic l'achète et la branche sous 48 h.
- Essai gratuit : une seule fois par personne (2 sites et 10 modifications par l'IA). Il faut confirmer son e-mail ; les adresses jetables, une 2e adresse sur le même téléphone ou trop de comptes depuis la même connexion ne donnent pas d'essai en plus. La mise en ligne n'est pas comprise dans l'essai.
- Connexion : un compte s'utilise sur 2 appareils au maximum. Se connecter sur un 3e appareil déconnecte le plus ancien (message « Votre compte a été ouvert sur un autre appareil »).
- Mot de passe oublié : sur l'écran de connexion, lien « Mot de passe oublié ? », recevoir un e-mail, cliquer sur le lien, choisir un nouveau mot de passe. Regarder aussi dans les spams.
- Installer l'appli sur le téléphone : dans Chrome, menu ⋮ puis « Ajouter à l'écran d'accueil ».

TARIFS
- Gratuit : créer et voir l'aperçu (2 sites créés par l'IA et 10 modifications par l'IA au maximum).
- Un site : 20 € une fois (50 modifications par l'IA). Pack 5 sites : 50 €. Hébergement : 30 € par an ou 2,50 € par mois. Le paiement en ligne n'est pas encore ouvert.
- Options : nom de domaine 15 €/an, newsletter/SMS 5 €/mois, événements 4 €/mois, allergènes par l'IA 3 € une fois, offres d'emploi 3 €/mois. Inclus pour tous : notifications, rapport du lundi, parrainage.

AUTRES OUTILS (onglet « Modifier moi-même »)
- Score « Votre site est complet à … % » tout en haut : il indique les 3 prochaines choses à ajouter (photos, horaires, avis…).
- « Ouvert maintenant / Fermé · ouvre à 12h » s'affiche tout seul sur le site si les horaires sont écrits simplement (ex. « Mardi – Samedi » et « 12h – 14h · 19h – 22h »).
- Bloc « Contact » : champ WhatsApp (numéro de portable) → bouton « Écrire sur WhatsApp » sur le site.
- Bloc « Questions fréquentes » : questions/réponses affichées sur le site (parking, animaux, réservation…). Une question sans réponse n'apparaît pas.
- Après une réservation, un rendez-vous ou un événement, le client peut l'ajouter à son agenda (Google ou iPhone).
- Supprimer un site : tout en bas de « Modifier moi-même », « Supprimer ce site » (définitif).

PROBLÈMES FRÉQUENTS
- Une modification ne se voit pas sur le site en ligne : toucher « Publier les modifications », puis recharger la page du site (attendre quelques secondes).
- « La création a échoué » ou l'IA ne répond pas : réessayer dans une minute ; vérifier la connexion Internet. Si un code apparaît (ex. « IA-529 », « BDD-42501 »), le noter et l'envoyer à l'équipe.
- « Vous avez déjà créé 2 sites gratuits » ou « vos 10 modifications gratuites » : limite du gratuit ; on peut toujours modifier soi-même dans « Modifier moi-même ».
- Le micro ne marche pas : autoriser le micro pour le site (icône à gauche de l'adresse dans Chrome, ou Paramètres du téléphone > Applications > Chrome > Autorisations > Micro). La dictée marche le mieux dans Chrome.
- Une photo ne s'envoie pas : formats JPG, PNG ou WebP, 8 Mo maximum ; vérifier la connexion.
- L'import ne marche pas : vérifier l'adresse ; certains sites protégés ou faits uniquement d'images ne peuvent pas être lus : créer le site avec le questionnaire à la place.
- Page blanche ou bouton qui ne réagit pas : recharger la page ; sinon se déconnecter et se reconnecter ; mettre Chrome à jour.
- Déconnecté sans raison : se reconnecter avec le même e-mail.
- Pour un vrai bug : écrire à siteclic.contact@gmail.com avec une capture d'écran et ce qui s'est passé.
`;
