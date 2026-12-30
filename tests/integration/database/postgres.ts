import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { SQL } from 'bun';
import { TransactionRollbackError } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/bun-sql';

import { type DatabaseClient } from '@/infrastructure/db/client';

import { containerName } from '../containerName';

let container: StartedPostgreSqlContainer;
let db: ReturnType<typeof connect>;

function connect(url: string) {
  return drizzle({ client: new SQL(url), jit: true });
}

// The version and the locale of the cluster. The image runs the migrations before it accepts connections.
export async function startPostgres() {
  container = await new PostgreSqlContainer('postgres:19-alpine')
    .withName(containerName('postgres'))
    .withEnvironment({ POSTGRES_INITDB_ARGS: '--encoding=UTF8 --locale=C' })
    .withCopyDirectoriesToContainer([{ source: 'atlas/migrations', target: '/docker-entrypoint-initdb.d' }])
    .start();
  db = connect(container.getConnectionUri());
}

export async function stopPostgres() {
  await db?.$client.close();
  await container?.stop();
}

/** For `it`. The transaction of the test is rolled back, so the tests do not see each other's rows. */
export function rolledBack(run: (db: DatabaseClient) => Promise<void>) {
  return async () => {
    const result = db.transaction(async (tx) => {
      await run(tx);
      tx.rollback();
    });
    await result.catch((error: unknown) => {
      if (!(error instanceof TransactionRollbackError)) {
        throw error;
      }
    });
  };
}

/** For `it` with more than one transaction. The test removes its rows by itself. */
export function committed(run: (db: DatabaseClient) => Promise<void>) {
  return () => run(db);
}
