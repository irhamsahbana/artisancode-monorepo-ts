import { execSync } from 'node:child_process'
import { resolve } from 'node:path'

import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

import * as schema from '@/db/schema'

import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql'

// `docker` may be only a shell alias for podman (not visible to execSync), so try both CLIs.
function removeContainer(id: string): void {
  for (const cli of ['docker', 'podman']) {
    try {
      execSync(`${cli} rm -f ${id}`, { timeout: 10_000, stdio: 'ignore' })
      return
    } catch {
      /* try the next CLI */
    }
  }
}

async function migrateDb(uri: string, apiDir: string): Promise<void> {
  const client = postgres(uri, { max: 1, onnotice: () => {} })
  try {
    await migrate(drizzle(client, { schema }), {
      migrationsFolder: resolve(apiDir, 'drizzle/migrations'),
    })
  } finally {
    await client.end()
  }
}

/**
 * Start a PostgreSQL container, push the schema via drizzle-kit CLI,
 * and return the drizzle instance + container reference for cleanup.
 *
 * Uses node subprocess for Testcontainers (bun has compatibility issues with it).
 */
export async function createTestDb(): Promise<{
  db: ReturnType<typeof drizzle>
  container: StartedPostgreSqlContainer
}> {
  const externalUri = process.env.TEST_DATABASE_URL
  if (externalUri) {
    const apiDir = resolve(import.meta.dir, '../../..')
    const client = postgres(externalUri, { onnotice: () => {} })
    const testDb = drizzle(client, { schema })
    await migrateDb(externalUri, apiDir)
    const container = { stop: async () => {} } as unknown as StartedPostgreSqlContainer
    return { db: testDb, container }
  }

  // import.meta.dir = api/src/__tests__/helpers
  const apiDir = resolve(import.meta.dir, '../../..')
  const apiNodeModules = resolve(apiDir, 'node_modules')

  const started = execSync(
    `node -e "
      const { PostgreSqlContainer } = require('${apiNodeModules}/@testcontainers/postgresql');
      (async () => {
        const c = await new PostgreSqlContainer('postgres:18-alpine')
          .withLabels({ 'jam-coffee-test': '1' }).withDatabase('test_db').withUsername('test').withPassword('test').start();
        process.stdout.write(JSON.stringify({ uri: c.getConnectionUri(), id: c.getId() }));
      })().catch(e => { process.stderr.write(e.message); process.exit(1); });
    "`,
    { encoding: 'utf-8', timeout: 30_000 },
  ).trim()
  const { uri, id: containerId } = JSON.parse(started) as { uri: string; id: string }

  const client = postgres(uri)
  const testDb = drizzle(client, { schema })

  await migrateDb(uri, apiDir)

  const container: StartedPostgreSqlContainer = {
    getConnectionUri: () => uri,
    getId: () => containerId,
    stop: async () => {
      try {
        await (testDb.$client as ReturnType<typeof postgres>).end()
      } catch {
        /* ignore */
      }
      removeContainer(containerId)
    },
  } as unknown as StartedPostgreSqlContainer

  return { db: testDb, container }
}

/**
 * Clean up: disconnect DB and stop container.
 */
export async function cleanupTestDb(
  container: StartedPostgreSqlContainer,
  db: ReturnType<typeof drizzle>,
): Promise<void> {
  try {
    await (db.$client as ReturnType<typeof postgres>).end()
  } catch {
    /* ignore */
  }
  try {
    await container.stop()
  } catch {
    /* ignore */
  }
}
