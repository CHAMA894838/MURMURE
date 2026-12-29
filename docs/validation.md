# Validation avant ouverture publique

## Tests réels à faire avec le projet prévisualisé (pas sur le site en production)

- [ ] Variables ajoutées à Vercel Preview ; la page d'information indique une adresse de contact valide.
- [ ] Déposer un texte depuis téléphone A, lire depuis ordinateur B en navigation privée ; vérifier qu'il est visible des deux côtés.
- [ ] Faire un dépôt vide, trop long, contenant une insulte ou une coordonnée : aucun enregistrement.
- [ ] Vérifier qu'un mot de tristesse ordinaire n'est pas systématiquement exclu.
- [ ] Simuler une panne de modération : aucune insertion ; l'utilisateur conserve son texte local dans le champ.
- [ ] Tester rafraîchissement, chargement de plus de 30 murmures, lecture aléatoire, partage natif et copie de lien.
- [ ] Avec un texte de test, envoyer des caractères HTML : affichage en texte, aucun code exécuté.
- [ ] Tester les signalements depuis des contextes réseau distincts ; à trois signalements le message est masqué. Vérifier la revue manuelle.
- [ ] Dans la DB de test uniquement, régler `expires_at` d'un texte de test à une date passée. Vérifier qu'il n'est plus accessible par l'API ; le job Cron le supprime et les signalements en cascade. Vérifier le journal du job.
- [ ] En utilisant exclusivement une clé publishable/anon, vérifier l'impossibilité de lire/écrire les tables ou d'invoquer les fonctions réservées.
- [ ] Vérifier avec les outils de développement navigateur qu'aucune clé secrète ne figure dans les ressources ni les réponses.
- [ ] Vérifier le rendu à 320, 390, 768 et 1440 px, clavier, lecteur d'écran et réduction d'animations.
- [ ] Vérifier que Vercel déploie effectivement les fonctions dans la prévisualisation.
- [ ] Valider les mentions légales et de confidentialité (responsable du traitement, contacts, droits, politique et conservation des prestataires), les conditions d'âge et les obligations applicables avant de cibler des adolescents.
- [ ] Organiser un contrôle humain des contenus signalés et d'éventuels retraits urgents. Prévoir un moyen d'interrompre les nouveaux dépôts si nécessaire.
- [ ] Établir des limites d'usage et alertes de coût sur les comptes prestataires avant partage public.

## Constat avant connexion

Le site original enregistrait les murmures dans localStorage : les anciens textes publics n'existent pas dans une base centrale ; chacun restait dans le navigateur où il avait été écrit. Aucun transfert silencieux des anciens textes n'est effectué. La nouvelle infrastructure ne doit pas être présentée comme déjà opérationnelle tant que le déploiement et les essais réels ci-dessus ne sont pas validés.

## Validation Supabase effectuée le 26 décembre 2026

- Projet dédié créé à Paris ; coût de création mensuel annoncé : 0 USD.
- Trois tables et cinq fonctions installées ; droits anon et authenticated révoqués, RLS activée.
- Test SQL transactionnel sous service_role réussi : dépôt, expiration exacte à 72 h, lecture, exclusion aléatoire, limite de cinq dépôts par heure, signalement dédupliqué, masquage au troisième signalement et disparition des éléments expirés/masqués à la lecture. Transaction annulée : zéro donnée de test résiduelle.
- Tâche Cron active et exécution réussie constatée.
- Advisors : avis informatifs seulement (RLS sans politique publique intentionnelle, index d'expiration neuf).
- Le site Vercel et ses variables secrètes restent à relier au projet. Ne pas publier avant les essais réels du parcours complet.

## V2 — météo intérieure

- Migration additive 003 appliquée au projet dédié. Validation SQL transactionnelle réelle : seuil de 5, doublons, masqués et expirés exclus, égalité = ciel changeant, insertion V1 compatible ; aucun texte de test résiduel.
- Fonctions réservées au serveur : accès anon/authenticated refusé.
- Tester en Preview : météo initiale En suspension, phrase et halo lisibles sur mobile, réduction des animations, aucun changement de teinte par message individuel. Après au moins cinq nouveaux textes distincts classifiables, observer l’état collectif. Ne pas publier des messages de test sur la production.
- Les variables secrètes doivent être autorisées sur la nouvelle branche Preview avant déploiement. Aucun nouveau secret requis.

## V2 — dernières vérifications du 28 décembre 2026

- [x] Migration 004 appliquée ; tests transactionnels réels : pause, refus des insertions V1 et V2, maintien de la lecture, reprise des dépôts, file de revue, signalement et masquage à trois signalements distincts. Transaction annulée sans conserver de texte de test.
- [x] Droits : anon ne peut accéder ni à la vue privée ni à l'interrupteur ; authenticated ne peut accéder aux paramètres ; Supabase Issues : aucun avertissement/critique (sécurité, performances, santé).
- [x] 22 tests automatisés réussis (services simulés). Panne de modération, pause, signalement d'un texte absent, protection renforcée et verrou de production.
- [x] Ciel : Canvas 192 × 120, générateur fractal d'environ 1,2 ko compressé gzip, pas de boucle de rendu JS. Aperçu de partage 1200 × 630 inférieur à 25 ko. Aucun chargement de ce visuel sur les pages du site.
- [ ] Rendu réel à contrôler en Preview sur Safari mobile et ordinateur, y compris les quatre largeurs et le réglage mouvement réduit. Le test Playwright a été préparé, mais Chromium est absent dans l'environnement de travail. Aucun score Lighthouse n'est revendiqué.
- [ ] Contrôle des couleurs et du mouvement avec la propriétaire ; essai des différents états météo lorsqu'un nombre suffisant de messages distincts est présent.
- [ ] Vérifier publication, lecture depuis deux appareils, partage/copie, expiration, report d'un message depuis le Preview, maintien du texte si erreur. Ne pas tester sur le site public.
- [ ] Adresse de contact dédiée (à créer après tests), mentions légales et politique définitive, opérateur et prestataires, protection des données sensibles, conditions d'âge, dispositif de signalement et retrait rapide. La version d'essai ne doit pas être ouverte aux adolescents : évaluer d'abord âge minimum, moyens de protection adaptés et exigences OpenAI relatives aux mineurs. Consulter le conseil juridique approprié.
- [ ] Organiser une revue humaine régulière et un circuit de retrait urgent. Éviter les collectes nouvelles non nécessaires. Mettre à jour la politique si les modalités changent.
- [ ] Vérifier quotas, alertes et conditions d'utilisation : Vercel Hobby, Supabase et OpenAI. Aucun changement de plan accordé pour l'instant.
- [ ] Après accord de lancement : créer/configurer les variables de production, dont l'adresse dédiée et `MURMURES_LAUNCH_APPROVED=true` ; fusionner la PR V2 puis V1 vers main (ou intégrer l'ensemble de la branche finale dans main) ; vérifier le déploiement public et l'aperçu de partage. Ne jamais republier de clés.

## Préparation du lancement — identité et garde-fous

- [x] Filtrage politique explicite enrichi côté serveur (français, anglais, quelques expressions arabes, accents, séparateurs et variantes courantes), et invitations à transmettre des coordonnées mieux détectées. Les pensées personnelles, y compris les prières et les émotions difficiles, ne sont pas exclues par principe. La détection reste partielle : les sous-entendus et autres langues, les faux positifs ou faux négatifs exigent une revue humaine. Le modèle de modération OpenAI n'est pas un classificateur politique ; aucun deuxième appel IA n'a été ajouté.
- [x] 28 tests automatisés réussis, dont refus de publications politiques avant toute transmission à la DB ou à la modération distante.
- [x] Favicon provisoire du souffle (deux traits), cohérent avec la carte de partage, sur toutes les pages. Aucun changement de design visible. Le logo définitif reste à valider avec la propriétaire.
- [x] Carte sociale existante conservée : métadonnées Open Graph et Twitter, URL et visuel génériques uniquement. Le bouton existant propose le partage natif (WhatsApp si disponible), sinon copie le lien. Pas de nouveau bouton, SDK social, collecte de contacts ou traçage.
- [ ] Après publication seulement : vérifier dans WhatsApp l'aperçu du lien public, l'image, le titre et la description ; le partage Preview protégé n'est pas un test fiable de la carte publique. Vérifier également l'icône d'onglet sur Safari et Chrome.
- [ ] Tester sur Preview des textes politiques, des pensées personnelles et des signalements sans diffuser les données d'essai hors du site. Évaluer les limites de la modération et le dispositif humain avant toute ouverture aux mineurs. Si une classification politique plus large est souhaitée, évaluer son coût et les traitements de données avant de choisir une solution.

## Règle éditoriale — sans drapeaux ni pays

- [x] Filtrage serveur avant insertion de tous les drapeaux emoji (régionaux ou symboliques) et des noms des 250 codes pays/territoires ISO 3166-1 + Kosovo, localisés en français, anglais et arabe par ICU/CLDR, complétés par des alias usuels. Les règles sont strictes même hors contexte politique ; des homonymes (ex. chili comme plat) peuvent être refusés. Les autres langues et toutes les formes de contournement ne sont pas garanties.
- [x] Les anciens textes contenant ces éléments sont masqués dans les réponses mur et lecture aléatoire de la nouvelle API ; aucune suppression ni modification des données stockées. Une page d’anciens textes masqués conserve son curseur. Les anciens textes déjà comptés dans la météo SQL peuvent encore y contribuer jusqu'à leur expiration sous 72 h. Les versions antérieures protégées n'ont pas reçu cette règle.
- [x] 34 tests automatisés réussis, notamment noms des 250 pays/territoires dans les trois langues, tous les drapeaux associés, drapeaux symboliques, pensées ordinaires, refus serveur sans appel externe et masquage d'anciens messages.
- [ ] Tester sur la nouvelle V2 un nom de pays, un drapeau puis une pensée neutre. Revoir avant mise en production les messages de test restants si nécessaire.

## Identité de partage approuvée — favicon et WhatsApp uniquement

- [x] Favicon `m.` : typographie serif, fond ivoire, PNG 64 × 64, vérifié visuellement à 16 px. Le nom de fichier change pour éviter l'ancien cache.
- [x] Carte sociale : `m.` / « Un mot, puis le silence. » / MURMURES ; dégradé figé à partir du champ fractal 888 et de la palette neutre, JPEG 1200 × 630 (environ 31 ko). Nouveau nom d'image, métadonnées OG/Twitter cohérentes. Aucun texte d'utilisateur.
- [x] Bouton de partage existant : invitation native « Je te laisse cet espace. 🤍 », copie simple du lien en repli. Pas de SDK ni compte WhatsApp, pas de nouveau bouton ou modification de la navigation.
- [x] 36 tests automatisés réussis, dont dimensions, poids, favicon sur toutes les pages et métadonnées de partage.
- [ ] Vérifier le favicon sur Safari et l’aperçu WhatsApp réel après publication publique ; le cache WhatsApp et la protection Vercel Preview empêchent de garantir cet aperçu actuellement.
- [ ] Logo définitif NON validé : garder le titre MURMURES actuel sans changement.
