import { loadConfig } from './config.ts';
import { connect, migrate } from './db.ts';
import { buildApp } from './app.ts';

const config = loadConfig();
const db = connect(config.DATABASE_URL);
await migrate(db);
const app = await buildApp(config, db);
await app.listen({ port: config.PORT, host: '0.0.0.0' });
