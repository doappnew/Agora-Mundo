# Déploiement (Testnet d'abord)

1. **Base** : créer un projet PostgreSQL (Supabase convient). Copier l'URL de connexion (mode « session »). Les migrations s'appliquent au démarrage.
2. **Hébergement** : sur Render, « New > Blueprint » avec ce dépôt (`render.yaml`), puis renseigner les variables de `.env.example`.
3. **Portail développeur Pi** (dans Pi Browser) : créer une application **Testnet**, déclarer l'URL Render, mettre la clé de vérification dans `PI_VALIDATION_KEY`, vérifier le domaine, créer le portefeuille de l'application, générer la clé API.
4. Copier la clé API dans `PI_API_KEY` et l'adresse publique G… dans `APP_WALLET_ADDRESS`. Ne jamais saisir ailleurs la clé secrète S….
5. **Premier administrateur** : se connecter une fois à l'application, puis, avec `DATABASE_URL` défini : `npm run admin:grant -- <pseudo_pi>`.
6. **Vérifier** : payer l’inscription marchand, publier un produit, l'acheter avec un second compte, contrôler la transaction sur l'explorateur Testnet.

## Avant le Mainnet
- Application Mainnet séparée, nouvelles clés, `PI_HORIZON_URL` Mainnet.
- Demande de portefeuille multisignature entrant auprès du Core Team.
- Avis juridique (détention de fonds pour des tiers, pages légales, pays visés).
- Sauvegardes quotidiennes et restauration testée ; surveillance des erreurs ; base et hébergement payants.
- Second facteur pour les administrateurs.

## Reprise après incident
Restaurer la dernière sauvegarde dans une base vide, pointer `DATABASE_URL` dessus, redéployer, puis comparer les paiements postérieurs à la sauvegarde avec le portail Pi et la blockchain.
