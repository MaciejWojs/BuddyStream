import { describe, expect, it } from 'bun:test';

import type { RedisClient } from 'bun';

import { BunKeyValueClient } from '@/infrastructure/key-value/BunKeyValueClient';

type Listener = (message: string, channel: string) => void;

const noop = () => {};

/** Behaves like the client of Bun 1.4.5: after a lost connection the server forgets the channels, the client does not. */
class RedisClientTest {
  connected = true;

  private readonly listeners = new Map<string, Listener[]>();

  onclose: () => void = noop;

  onconnect: () => void = noop;

  private readonly subscribed = new Set<string>();

  async connect() {
    this.connected = true;
    this.onconnect();
  }

  deliver(channel: string, message: string) {
    if (!this.subscribed.has(channel)) {
      return;
    }
    for (const listener of this.listeners.get(channel) ?? []) {
      listener(message, channel);
    }
  }

  restart() {
    this.connected = false;
    this.subscribed.clear();
    this.onclose();
  }

  async subscribe(channel: string, listener: Listener) {
    this.subscribed.add(channel);
    this.listeners.set(channel, [...(this.listeners.get(channel) ?? []), listener]);
  }

  async unsubscribe(channel: string) {
    this.subscribed.delete(channel);
    this.listeners.delete(channel);
  }
}

describe('BunKeyValueClient', () => {
  it('delivers a message once to each listener, also after the server restarts', async () => {
    const redis = new RedisClientTest();
    const client = new BunKeyValueClient(redis as unknown as RedisClient);
    const received: string[] = [];
    await client.subscribe('room', (message) => received.push(`first ${message}`));
    await client.subscribe('room', (message) => received.push(`second ${message}`));

    for (const message of ['1', '2']) {
      const restored = Promise.withResolvers<void>();
      client.onConnect(restored.resolve);
      redis.restart();
      await restored.promise;
      redis.deliver('room', message);
    }

    expect(received).toEqual(['first 1', 'second 1', 'first 2', 'second 2']);
  });
});
