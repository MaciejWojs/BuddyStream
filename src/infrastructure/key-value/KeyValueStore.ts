import { BunKeyValueClient } from './BunKeyValueClient';
import { type IKeyValueClient, type KeyValueMessageHandler } from './IKeyValueClient';
import { type IKeyValueStore } from './IKeyValueStore';

export class KeyValueStore implements IKeyValueStore {
  constructor(
    private readonly commands: IKeyValueClient,
    private readonly subscriptions: IKeyValueClient
  ) {}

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

  async deleteField(key: string, field: string) {
    return (await this.commands.hdel(key, field)) > 0;
  }

  async expire(key: string, ttlSeconds: number) {
    await this.commands.expire(key, wholeSeconds(ttlSeconds));
  }

  get(key: string) {
    return this.commands.get(key);
  }

  getFields(key: string) {
    return this.commands.hgetall(key);
  }

  increment(key: string) {
    return this.commands.incr(key);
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

  async setField(key: string, field: string, value: string) {
    await this.commands.hset(key, field, value);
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
