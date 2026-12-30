import { afterAll, beforeAll } from 'bun:test';

import { type StartedValkeyContainer, ValkeyContainer } from '@testcontainers/valkey';

import { createKeyValueStore, type KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';

const START_TIMEOUT_MS = 120_000;

/** Starts the version of the cluster for the tests of a file. After `restart` only a chosen port stays the same. */
export function startValkey(port?: number) {
  const stores: KeyValueStore[] = [];
  let container: StartedValkeyContainer;

  beforeAll(async () => {
    container = await new ValkeyContainer('valkey/valkey:8.1')
      .withExposedPorts(port ? { container: 6379, host: port } : 6379)
      .start();
  }, START_TIMEOUT_MS);

  afterAll(async () => {
    for (const store of stores) {
      store.close();
    }
    await container?.stop();
  });

  return {
    /** The connections of one more instance of the backend. */
    connect() {
      const store = createKeyValueStore(container.getConnectionUrl());
      stores.push(store);
      return store;
    },
    restart: () => container.restart()
  };
}

export async function waitUntil(isDone: () => boolean | Promise<boolean>) {
  while (!(await isDone())) {
    await Bun.sleep(10);
  }
}
