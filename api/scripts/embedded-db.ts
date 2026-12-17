/**
 * Runs a real PostgreSQL 17 server for local development without Docker.
 * Data is kept in api/.pgdata between runs. Uses the same port and credentials
 * as docker-compose.yml, so DATABASE_URL works with either — just don't run both at once.
 *
 *   npm run db:embedded        (leave it running in its own terminal)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import EmbeddedPostgres from 'embedded-postgres';

const dataDir = path.resolve(fileURLToPath(new URL('..', import.meta.url)), '.pgdata');
const firstRun = !fs.existsSync(path.join(dataDir, 'PG_VERSION'));

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'orderhub',
  password: 'orderhub',
  port: 5432,
  persistent: true,
});

async function main() {
  if (firstRun) {
    console.log('Initialising a new database cluster in api/.pgdata …');
    await pg.initialise();
  }
  await pg.start();
  if (firstRun) await pg.createDatabase('orderhub');

  console.log('PostgreSQL is running on localhost:5432');
  console.log('DATABASE_URL=postgresql://orderhub:orderhub@localhost:5432/orderhub');
  if (firstRun) console.log('Next: in another terminal run  npm run db:setup  (migrations + seed)');
  console.log('Press Ctrl+C to stop.');

  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch(async (err) => {
  console.error(err);
  await pg.stop().catch(() => {});
  process.exit(1);
});
