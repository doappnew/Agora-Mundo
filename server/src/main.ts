import { loadConfig } from './config.ts';
import { connect, migrate } from './db.ts';
import { buildApp } from './app.ts';
import { ensureSessionSecret } from './session-secret.ts';

const config = loadConfig();
const db = connect(config.DATABASE_URL);
await migrate(db);
await ensureSessionSecret(config, db);
const app = await buildApp(config, db);
await app.listen({ port: config.PORT, host: '0.0.0.0' });
