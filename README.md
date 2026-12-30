# Agora Mundo

Place de marché multi-boutiques payée en Pi.

- `server/` : API Fastify + PostgreSQL (`migrations/`, `src/`, `test/`)
- `web/` : application React (mobile d'abord, français et anglais)
- `docs/` : déploiement, administration, état d'avancement

## Développement

Node 22+ et PostgreSQL 16 avec les extensions `pg_trgm` et `unaccent`.

```bash
npm run build
npm test            # base de test : TEST_DATABASE_URL (elle est effacée à chaque fois)
npm run typecheck
cd server && npx tsx test/demo.ts   # démonstration locale avec un faux serveur Pi, port 3000
```

La démonstration locale sert aux tests ; la connexion et le paiement depuis un navigateur ordinaire demandent un SDK simulé.
En production, seules les adresses officielles de Pi sont acceptées.

## Test de réception (Testnet uniquement)

L'application envoie 0,1 Test-Pi à 5 pionniers au maximum, une seule fois par compte (bloc « Test de réception » dans le Profil).

Prérequis côté Pi : URL validée dans le Developer Portal, portefeuille de l'application créé sur Testnet et approvisionné en Test-Pi, `PI_API_KEY` de cette application.
Variables : `TEST_RECEIVE_ENABLED=1`, `WALLET_PRIVATE_SEED` (secret ; à défaut `APP_WALLET_SEED`), `TEST_RECEIVE_AMOUNT` (facultatif).

Une demande au statut `a_verifier` ne sera jamais renvoyée automatiquement : contrôlez son `txid` sur l'explorateur Testnet avant toute action (table `test_receive_claims`).

Ne pas porter cette fonction sur Mainnet. Pour la retirer : `server/src/test-receive.ts`, `server/test/test-receive.test.ts`, `web/src/test-receive.tsx` et les lignes qui les importent.
