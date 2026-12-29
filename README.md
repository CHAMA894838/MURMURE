# MURMURES

Journal collectif de mots silencieux, pensées libres et rêves sans auteur.

Murmures propose un espace sans compte, sans profil, sans likes ni compteur : écrire, lire, partager, puis laisser les mots s'envoler. Le design d'origine (Georgia, fond papier clair, navigation simple) est conservé. Les murmures sont publics et éphémères, non un espace de messagerie privée.

## V1 — finalisation technique

- Site statique HTML/CSS/JavaScript : Vercel ; API Node côté serveur.
- Base commune Supabase : liste paginée de 30, lecture aléatoire, écriture depuis tout appareil.
- Visibilité pendant 72 h ; filtrage à la lecture et purge SQL automatique toutes les minutes.
- Pictogramme de souffle minimaliste, rendu en bulles très légèrement animées et lisibles, prise en compte du mouvement réduit.
- Partage natif du navigateur, copie du lien en repli.
- Filtrage serveur des insultes explicites, liens, coordonnées et politique manifeste ; modération automatisée OpenAI obligatoire avant insertion ; signalement anonyme et masquage après trois signalements distincts. Limites : faux positifs, faux négatifs, recherche de contournements et campagnes coordonnées restent possibles. Assurer une surveillance humaine.
- Accès à la DB par le serveur uniquement, RLS sans politiques publiques, requêtes paramétrées, textes rendus via textContent, limitation des dépôts, empreinte HMAC d'IP (donnée pseudonymisée, pas anonymisée), en-têtes de sécurité.
- Pas de nouvelle palette, de publicité, de compte ou de réseau social.

## Déploiement sans toucher à la production

1. Créer une branche GitHub de travail et une prévisualisation Vercel.
2. Le projet Supabase dédié MURMURES a été créé le 26 décembre 2026 à Paris. Réutiliser ce projet (ne pas en créer un second). Pour une nouvelle instance, choisir le forfait et la région adaptés ; ne pas supposer que le service restera gratuit à tout volume.
3. Les migrations `supabase/001_murmures.sql` et `supabase/002_expiration.sql` ont été appliquées au projet dédié. Le job `murmures-purge-v1` a été vérifié actif et son exécution a réussi. Pour une nouvelle instance uniquement, exécuter ces scripts dans le SQL Editor Supabase.
4. Dans Vercel → projet MURMURES → Settings → Environment Variables, renseigner **uniquement côté serveur** :
   - `SUPABASE_URL` — URL du projet,
   - `SUPABASE_SERVICE_ROLE_KEY` — clé secrète Supabase `sb_secret_...` (ou ancienne clé JWT service_role) ;
   - `OPENAI_API_KEY` — clé API OpenAI dédiée à la modération. Vérifier les conditions et limites du service ;
   - `MURMURES_RATE_SECRET` — secret aléatoire (par exemple générer avec `openssl rand -hex 32`) ;
   - `MURMURES_CONTACT_EMAIL` — adresse de contact réelle, créée et testée par la propriétaire.
   Ne jamais mettre ces clés dans GitHub, le HTML, le JS client ou une conversation. Les dépôts sont désactivés tant que ces informations ne sont pas renseignées.
5. Redéployer la prévisualisation après configuration. Exécuter les vérifications dans `docs/validation.md`.
6. Valider le rendu et le fonctionnement avec la propriétaire, notamment sur mobile, et examiner les conditions de confidentialité des sous-traitants, l'information sur les données et le dispositif de modération. Fusionner seulement ensuite la branche. Vercel peut automatiquement déployer la branche principale.
7. Le nom de domaine personnalisé est facultatif. Aucun achat ni ouverture de compte payant ne sont nécessaires pour examiner le code V1.

### Tests

`npm test` : tests unitaires et tests du handler avec services simulés, sans dépense ni vrais messages.
`node test/browser-smoke.cjs` : test navigateur avec une API locale simulée (Playwright et Chromium requis).
Les tests simulés ne remplacent pas un test de production Supabase/Vercel. Voir la checklist.

### Administration

Consulter les messages signalés dans Supabase Table Editor (tables `murmures_reports` et `murmures`), masquer un message en réglant `hidden=true`, supprimer si nécessaire. Définir une fréquence de revue, une procédure de retrait et un moyen de contact avant la diffusion large. Ne pas télécharger les textes par défaut. Les empreintes de contrôle des dépôts sont purgées au-delà de 24 h par la tâche minute ; les empreintes des signalements sont supprimées en cascade avec leur murmure. Les sauvegardes et journaux des prestataires relèvent de leur configuration et de leurs politiques ; aucune garantie de suppression immédiate de toutes les copies.

### V2 — Météo intérieure

- Météo des mots visibles sur 72 heures : Éclaircie, Brume, Pluie, Souffle, Accalmie, état mixte (« Ciel changeant ») et attente (« En suspension »).
- À la publication, une classification lexicale locale et prudente ajoute une tonalité interne facultative. Une expression floue, mixte ou négative peut rester sans tonalité. Pas d'appel IA supplémentaire, de score émotionnel individuel, de diagnostic ou de véritable calcul quantique.
- La base ne retient que les messages non masqués et non expirés. Les doublons sont dédupliqués ; un minimum de cinq textes distincts classifiables est requis et une tonalité dominante doit dépasser la moitié de ces textes. Le serveur ne renvoie que l'état symbolique, sans chiffres. Le seuil ne constitue pas une garantie d'anonymat statistique.
- Les anciens messages V1 ne sont pas classés rétroactivement ; le ton interne est supprimé avec son texte. L'interface masque la météo si le service est indisponible et préserve le reste de la navigation.
- Migration additive `supabase/003_murmures_weather.sql`, à appliquer une fois avant le déploiement V2. Pas de nouvelle clé ni de nouveau service. Tester V2 sur une branche distincte avec les variables Vercel Preview dédiées.

## Documentation officielle

- Supabase Cron : https://supabase.com/docs/guides/cron
- Supabase clés API : https://supabase.com/docs/guides/getting-started/api-keys
- Vercel Functions : https://vercel.com/docs/functions
- Vercel variables : https://vercel.com/docs/environment-variables
- Modération OpenAI : https://developers.openai.com/api/docs/guides/moderation

## V2 — finalisation de la prévisualisation (28 décembre 2026)

- Toutes les pages reçoivent la même météo intérieure collective. Dégradé doux et texture de nuages fractale calculée une seule fois (Canvas 192 × 120, quatre octaves), puis déplacement CSS lent ; aucun script de rendu par image, aucune bibliothèque graphique ou image téléchargée pour le ciel. Les bulles se déplacent de 10 px. Les mouvements peuvent être suspendus et respectent le réglage de réduction des animations de l'appareil.
- Alignement des trois actions sur ordinateur, disposition verticale sur petit écran, marges et boutons cohérents. Aperçu de partage au format 1200 × 630, léger, sans message d'utilisateur. Métadonnées de partage et indexation de l'accueil et de la page d'information uniquement (noindex sur les textes et l'API).
- Migration additive 004 : interrupteur privé et file de signalements privée, testés sur la base de prévisualisation. Aucun compte d'administration public ; la propriétaire administre via son compte Supabase existant. Aucun nouveau projet, abonnement ou secret pour tester.
- Pour la version actuelle, les bulles n’ont plus de pictogramme : le texte seul reste visible, avec le signalement.
- En production uniquement, le dépôt reste verrouillé tant que `MURMURES_LAUNCH_APPROVED=true` n'a pas été ajouté après validation. Utiliser une adresse de contact dédiée, non personnelle. Les lectures ne nécessitent pas cette variable.
- Public souhaité : adolescents et adultes à terme. Pour l'instant, tests privés avec des adultes ; ne pas ouvrir aux mineurs avant évaluation du dispositif de protection et validation juridique. La modération automatique n'est pas une garantie de sécurité. Ne pas demander l'âge précis, le nom, l'école ou les coordonnées dans un murmure. Pas de diagnostic ou mesure émotionnelle individuelle.

### Gérer les signalements et suspendre les dépôts

Dans Supabase → Table Editor, ouvrir `murmures_moderation_queue` (vue privée). Elle indique le texte, son identifiant, l'expiration, le nombre de signalements et son état masqué. Pour masquer un texte, ouvrir `murmures`, retrouver l'identifiant et régler `hidden=true`. Le masquage est immédiat côté API ; un visiteur ayant déjà chargé la page pourra encore voir une copie jusqu'au rafraîchissement ou à l'expiration. Après revue, supprimer si nécessaire ou remettre `hidden=false` si la publication respecte les règles. Les signalements ne sont pas un verdict automatique.

Urgence : ouvrir `murmures_settings`, changer `accepting` de `true` à `false`. Les nouveaux dépôts sont bloqués par la fonction serveur et le trigger de base, y compris via une ancienne API. La lecture et les signalements restent possibles. Pour reprendre après résolution, remettre `true`. Il ne s'agit pas d'un arrêt de toute consultation.

### Avant l'ouverture

Voir [la checklist](docs/validation.md). Garder le déploiement Preview protégé tant que les tests restent en cours. Les variables déjà configurées sur la branche V2 sont réutilisées. Les variables de production devront être configurées uniquement au moment de la publication, avec une adresse de contact approuvée. Le lien canonique de partage est celui de la production ; l'aperçu WhatsApp réel sera contrôlé après mise en ligne.

La politique de protection des données et la surveillance humaine sont à finaliser avant la diffusion. Définir la base juridique, les traitements éventuels de données sensibles, la durée de conservation chez les prestataires et les modalités d'exercice des droits, et les mesures de protection des mineurs :
- https://www.cnil.fr/fr/les-bases-legales/consentement
- https://www.cnil.fr/fr/recommandation-1-encadrer-la-capacite-dagir-des-mineurs-en-ligne
- https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance

Surveiller les quotas et la facturation sur Vercel (Usage), Supabase (Usage/Billing), et OpenAI (Usage et Limits du projet). Le forfait gratuit n'est ni illimité ni une garantie de coût futur ; ne pas passer à un forfait supérieur sans choix explicite de la propriétaire. Les budgets OpenAI peuvent être des seuils d'alerte, pas des plafonds bloquants ; en cas d'abus suspendre les dépôts. Vérifier les conditions du forfait Vercel Hobby avant toute utilisation commerciale.

### Finitions de lancement

Le favicon provisoire reprend le souffle de la carte sociale sur toutes les pages. Le logo définitif n'est pas encore validé. Le bouton de partage existant ouvre les destinations natives disponibles, notamment WhatsApp si l'appareil le propose, avec copie du lien en repli. La carte sociale est configurée pour le domaine de production ; aucun texte public n'entre dans ce visuel. Le test de récupération de la carte par WhatsApp devra être effectué une fois le domaine public prêt.

Les règles locales de politique et de contact ont été élargies sans ajouter de service, d'appel IA ou de collecte de données. Leur couverture reste limitée ; ne pas promettre un filtrage politique intégral. Les contenus nuisibles restent traités par la modération OpenAI, les signalements et la revue humaine. Voir `docs/validation.md` pour les essais avant lancement.

Règle de lancement : aucun drapeau (national ou symbolique) ni nom de pays ou territoire, même apolitique. `lib/geography.js` utilise les codes ISO 3166-1 et les noms ICU/CLDR en français, anglais et arabe, avec des alias supplémentaires ; la règle est lexicale et n'est pas infaillible. Elle ne modifie pas les textes stockés. Les anciennes publications non conformes sont filtrées à la lecture par la nouvelle API ; leur contribution à la météo SQL peut subsister jusqu'à leur expiration. Aucun changement de base de données ou appel externe requis.

Identité de partage validée par la propriétaire : favicon `m.` et nouvelle carte « Un mot, puis le silence. » avec une version statique du ciel fractal (JPEG ~31 ko). Les fichiers sont versionnés par de nouveaux noms pour limiter les anciens caches. Le texte de partage natif est « Je te laisse cet espace. 🤍 ». Le logo définitif n'est pas validé : le titre existant de l'accueil est préservé. L'aperçu WhatsApp public reste à tester à la mise en production.
