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
