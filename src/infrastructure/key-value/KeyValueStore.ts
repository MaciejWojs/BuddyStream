import { BunKeyValueClient } from './BunKeyValueClient';
import { type IKeyValueClient, type KeyValueMessageHandler } from './IKeyValueClient';
import { type IKeyValueStore } from './IKeyValueStore';

export class KeyValueStore implements IKeyValueStore {
  private commandsReady = true;

  private readonly readyListeners = new Set<() => void>();

  private subscriptionsReady = true;

  constructor(
    private readonly commands: IKeyValueClient,
    private readonly subscriptions: IKeyValueClient
  ) {
    this.commands.onClose(() => {
      this.commandsReady = false;
    });
    this.commands.onConnect(() => {
      this.commandsReady = true;
      this.emitReady();
    });
    this.subscriptions.onClose(() => {
      this.subscriptionsReady = false;
    });
    this.subscriptions.onConnect(() => {
      this.subscriptionsReady = true;
      this.emitReady();
    });
  }

  close() {
    this.commands.close();
    this.subscriptions.close();
  }

  async decrement(key: string) {
    return this.commands.decr(key);
  }

  async delete(key: string) {
    await this.commands.del(key);
  }

  private emitReady() {
    if (!this.commandsReady || !this.subscriptionsReady) {
      return;
    }
    for (const listener of this.readyListeners) {
      listener();
    }
  }

  async expire(key: string, ttlSeconds: number) {
    await this.commands.expire(key, wholeSeconds(ttlSeconds));
  }

  get(key: string) {
    return this.commands.get(key);
  }

  increment(key: string) {
    return this.commands.incr(key);
  }

  onReady(listener: () => void) {
    this.readyListeners.add(listener);
  }

  async publish(channel: string, message: string) {
    await this.commands.publish(channel, message);
  }

  async set(key: string, value: string, ttlSeconds?: number) {
    if (ttlSeconds === undefined) {
      await this.commands.set(key, value);
      return;
    }
    await this.commands.set(key, value, 'EX', seconds(ttlSeconds));
  }

  async setIfAbsent(key: string, value: string, ttlSeconds: number) {
    const stored = await this.commands.set(key, value, 'EX', seconds(ttlSeconds), 'NX');
    return stored === 'OK';
  }

  async subscribe(channel: string, handler: KeyValueMessageHandler) {
    await this.subscriptions.subscribe(channel, handler);
  }

  async unsubscribe(channel: string) {
    await this.subscriptions.unsubscribe(channel);
  }
}

export function createKeyValueStore(url: string) {
  return new KeyValueStore(BunKeyValueClient.open(url), BunKeyValueClient.open(url));
}

function seconds(ttlSeconds: number) {
  return String(wholeSeconds(ttlSeconds));
}

function wholeSeconds(ttlSeconds: number) {
  if (!Number.isInteger(ttlSeconds) || ttlSeconds < 1) {
    throw new Error('TTL must be a positive whole number of seconds');
  }
  return ttlSeconds;
}
