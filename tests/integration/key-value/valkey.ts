import { type StartedValkeyContainer, ValkeyContainer } from '@testcontainers/valkey';

import { createKeyValueStore, type KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';

import { containerName } from '../containerName';

// After a restart Docker would choose another one.
const PORT = 16_379;

const stores: KeyValueStore[] = [];
let container: StartedValkeyContainer;

/** The version of the cluster. */
export async function startValkey() {
  container = await new ValkeyContainer('valkey/valkey:8.1')
    .withName(containerName('valkey'))
    .withExposedPorts({ container: 6379, host: PORT })
    .start();
}

export async function stopValkey() {
  for (const store of stores) {
    store.close();
  }
  await container?.stop();
}

export function restartValkey() {
  return container.restart();
}

/** The connections of one more instance of the backend. */
export function connect() {
  const store = createKeyValueStore(container.getConnectionUrl());
  stores.push(store);
  return store;
}

export async function waitUntil(isDone: () => boolean | Promise<boolean>) {
  while (!(await isDone())) {
    await Bun.sleep(10);
  }
}
