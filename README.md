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
