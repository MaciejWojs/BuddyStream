import { RedisClient, type RedisOptions } from 'bun';

import { type IKeyValueClient, type KeyValueMessageHandler } from './IKeyValueClient';
import { connectWithRetries, reconnectDelay } from './reconnect';

const clientOptions = {
  autoReconnect: true,
  maxRetries: 20
} satisfies RedisOptions;

export class BunKeyValueClient implements IKeyValueClient {
  private readonly channels = new Map<string, Set<KeyValueMessageHandler>>();

  private readonly closeListeners = new Set<() => void>();

  private readonly connectListeners = new Set<() => void>();

  private opening = false;

  private reconnecting = false;

  private restoring = false;

  private stopped = false;

  constructor(private readonly client: RedisClient) {
    this.client.onconnect = () => {
      if (this.restoring || this.opening) {
        this.notifyConnected();
        return;
      }
      void this.restore().then(() => {
        this.notifyConnected();
      });
    };
    this.client.onclose = () => {
      if (this.stopped) {
        return;
      }
      for (const listener of this.closeListeners) {
        listener();
      }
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

  incr(key: string) {
    return this.command(() => this.client.incr(key));
  }

  private notifyConnected() {
    for (const listener of this.connectListeners) {
      listener();
    }
  }

  onClose(listener: () => void) {
    this.closeListeners.add(listener);
  }

  onConnect(listener: () => void) {
    this.connectListeners.add(listener);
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

  private async restore() {
    this.restoring = true;
    try {
      for (const [channel, listeners] of this.channels) {
        // Bun forgets the subscription on the server but keeps the listener, so subscribing again would add a second one.
        await this.client.unsubscribe(channel);
        for (const listener of listeners) {
          await this.client.subscribe(channel, listener);
        }
      }
    } finally {
      this.restoring = false;
    }
  }

  set(key: string, value: string, ...options: string[]) {
    return this.command(() => this.client.set(key, value, ...options));
  }

  async subscribe(channel: string, listener: KeyValueMessageHandler) {
    const listeners = this.channels.get(channel) ?? new Set<KeyValueMessageHandler>();
    listeners.add(listener);
    this.channels.set(channel, listeners);
    this.opening = true;
    try {
      await this.ensureConnected();
      return await this.client.subscribe(channel, listener);
    } finally {
      this.opening = false;
    }
  }

  async unsubscribe(channel: string) {
    this.channels.delete(channel);
    if (!this.client.connected) {
      return;
    }
    await this.client.unsubscribe(channel);
  }
}
