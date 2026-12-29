# Administration

Rôles : super administrateur (tout), modérateur (boutiques, produits, signalements), finance (commissions, reversements, paiements).

- **Boutiques** : vérifier l'identité hors application avant d'accorder le badge. Modifier le nom ou le portefeuille le retire.
- **Catégories** : une nouvelle catégorie apparaît aussitôt dans le marché. Sous-catégorie : indiquer le numéro de la catégorie parente.
- **Inscription** : prix unique en Pi pour devenir marchand à vie (10 Pi par défaut, provisoire). Modifier le prix ne touche pas les marchands déjà inscrits.
- **Commission** : pourcentage prélevé sur chaque vente.
- **Commissions** : règle de la boutique, sinon de la catégorie, sinon taux général. Le taux est figé à la commande.
- **Reversements** : payer depuis le portefeuille de l'application, coller le TXID ; il n'est accepté que si la blockchain confirme destinataire et montant.
- **Litiges** : « Livrée » libère les fonds ; « Remboursée » exige le TXID du remboursement vers l'acheteur.
- **Paiements « à examiner »** : argent reçu pour une commande déjà annulée. Rembourser l'acheteur à la main et conserver le TXID (pas encore d'écran dédié).
