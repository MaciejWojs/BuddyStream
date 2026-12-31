import { RedisClient, type RedisOptions } from 'bun';

import { type IKeyValueClient, type KeyValueMessageHandler } from './IKeyValueClient';
import { connectWithRetries, reconnectDelay } from './reconnect';

const clientOptions = {
  autoReconnect: true,
  maxRetries: 20
} satisfies RedisOptions;

export class BunKeyValueClient implements IKeyValueClient {
  private reconnecting = false;

  private stopped = false;

  constructor(private readonly client: RedisClient) {
    this.client.onclose = () => {
      void this.reconnect();
    };
  }

  static open(url: string) {
    return new BunKeyValueClient(new RedisClient(url, clientOptions));
  }

  close() {
    this.stopped = true;
    this.client.close();
  }

  private async command<T>(run: () => Promise<T>) {
    await this.ensureConnected();
    return run();
  }

  decr(key: string) {
    return this.command(() => this.client.decr(key));
  }

  del(...keys: string[]) {
    return this.command(() => this.client.del(...keys));
  }

  private async ensureConnected() {
    if (this.stopped) {
      throw new Error('Key value client is closed');
    }
    if (this.client.connected) {
      return;
    }
    await connectWithRetries(() => this.client.connect(), {
      attempts: Number.POSITIVE_INFINITY,
      delay: reconnectDelay
    });
  }

  expire(key: string, seconds: number) {
    return this.command(() => this.client.expire(key, seconds));
  }

  get(key: string) {
    return this.command(() => this.client.get(key));
  }

  hdel(key: string, field: string) {
    return this.command(() => this.client.hdel(key, field));
  }

  hgetall(key: string) {
    return this.command(() => this.client.hgetall(key));
  }

  hset(key: string, field: string, value: string) {
    return this.command(() => this.client.hset(key, field, value));
  }

  incr(key: string) {
    return this.command(() => this.client.incr(key));
  }

  publish(channel: string, message: string) {
    return this.command(() => this.client.publish(channel, message));
  }

  private async reconnect() {
    if (this.stopped || this.reconnecting) {
      return;
    }
    this.reconnecting = true;
    try {
      await this.ensureConnected();
    } catch {
      return;
    } finally {
      this.reconnecting = false;
    }
  }

  set(key: string, value: string, ...options: string[]) {
    return this.command(() => this.client.set(key, value, ...options));
  }

  /** After a lost connection Bun subscribes again by itself. */
  subscribe(channel: string, listener: KeyValueMessageHandler) {
    return this.command(() => this.client.subscribe(channel, listener));
  }

  async unsubscribe(channel: string) {
    if (!this.client.connected) {
      return;
    }
    await this.client.unsubscribe(channel);
  }
}
