import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TestProject } from 'vitest/node';

/**
 * Gives the test run its own PostgreSQL database.
 * - If TEST_DATABASE_URL is set (e.g. a dedicated test DB in docker compose or CI), migrations are applied to it.
 *   Each test file truncates the tables it uses, so never point this at a database you care about.
 * - Otherwise an embedded PostgreSQL server is started in a temp folder (no Docker needed).
 */
export default async function setup(project: TestProject) {
  const apiRoot = fileURLToPath(new URL('..', import.meta.url));
  let url = process.env.TEST_DATABASE_URL;
  let stop: (() => Promise<void>) | undefined;

  if (!url) {
    const { default: EmbeddedPostgres } = await import('embedded-postgres');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orderhub-test-pg-'));
    const port = 54329 + Math.floor(Math.random() * 500);
    const pg = new EmbeddedPostgres({ databaseDir: dir, user: 'test', password: 'test', port, persistent: false, onLog: () => {} });
    await pg.initialise();
    await pg.start();
    await pg.createDatabase('orderhub_test');
    url = `postgresql://test:test@localhost:${port}/orderhub_test`;
    stop = async () => {
      await pg.stop();
      // Windows can keep the data files locked for a moment after shutdown; cleanup is best-effort.
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
      } catch {
        /* temp folder; the OS will clear it */
      }
    };
  }

  try {
    execSync('npx prisma migrate deploy', {
      cwd: apiRoot,
      env: { ...process.env, DATABASE_URL: url, PRISMA_HIDE_UPDATE_MESSAGE: '1' },
      stdio: 'pipe',
    });
  } catch (err) {
    await stop?.();
    throw err;
  }

  project.provide('databaseUrl', url);

  return async () => {
    await stop?.();
    fs.rmSync(path.join(apiRoot, 'test', '.uploads'), { recursive: true, force: true, maxRetries: 5 });
  };
}

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}
