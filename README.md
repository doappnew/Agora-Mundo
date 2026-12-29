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
