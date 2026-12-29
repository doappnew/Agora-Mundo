# État d'avancement (29 décembre 2026)

## Fait et testé automatiquement (API)
Parcours d’entrée (bienvenue, confidentialité acceptée et enregistrée, connexion), connexion Pi vérifiée côté serveur, inscription marchand unique à vie, boutique, produits, recherche, panier multi-boutiques, paiement (idempotence, montant, annulation), commissions, registre immuable, livraison, avis, litige et remboursement, reversement vérifié, isolation des boutiques, expiration.

## Parcouru dans un navigateur (SDK Pi simulé)
Devenir marchand, créer la boutique, publier deux produits, acheter, expédier, réceptionner, tableau de bord.

## Écrit mais sans test
Écrans d'administration, messagerie, favoris, signalements, export CSV, changement de formule.

## Pas encore fait
- Essai réel dans Pi Browser avec une clé Testnet
- Employés de boutique, retours produits, retrait en boutique, transporteurs, frais par pays
- Vidéo des produits, produits à proximité, bannières et paramètres de la plateforme, TVA
- Messages d'erreur du serveur en anglais
- Stockage S3 (les images sont en base), Redis, file de tâches, surveillance, sauvegardes, tests de charge
- Second facteur administrateur
- Libération automatique du stock d'un paiement approuvé puis abandonné (traité à la reconnexion de l'acheteur)
