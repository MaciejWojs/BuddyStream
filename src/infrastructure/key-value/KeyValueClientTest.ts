import { type IKeyValueClient, type KeyValueMessageHandler } from './IKeyValueClient';

type Entry = {
  expiresAt: number | null;
  value: string;
};

type Subscription = {
  channel: string;
  handler: KeyValueMessageHandler;
  owner: KeyValueClientTest;
};

type KeyValueTestState = {
  keys: Map<string, Entry>;
  now: () => number;
  subscriptions: Subscription[];
};

export class KeyValueClientTest implements IKeyValueClient {
  constructor(private readonly state: KeyValueTestState) {}

  static create(now: () => number = () => Date.now()) {
    return new KeyValueClientTest({
      keys: new Map(),
      now,
      subscriptions: []
    });
  }

  private add(key: string, delta: number) {
    const current = this.entry(key);
    const next = integer(current?.value ?? null) + delta;
    this.state.keys.set(key, {
      expiresAt: current?.expiresAt ?? null,
      value: String(next)
    });
    return next;
  }

  close() {
    this.state.subscriptions = this.state.subscriptions.filter((subscription) => subscription.owner !== this);
  }

  async decr(key: string) {
    return this.add(key, -1);
  }

  async del(...keys: string[]) {
    let removed = 0;
    for (const key of keys) {
      if (this.entry(key)) {
        this.state.keys.delete(key);
        removed += 1;
      }
    }
    return removed;
  }

  duplicate() {
    return new KeyValueClientTest(this.state);
  }

  private entry(key: string) {
    const stored = this.state.keys.get(key);
    if (!stored) {
      return null;
    }
    if (stored.expiresAt !== null && stored.expiresAt <= this.state.now()) {
      this.state.keys.delete(key);
      return null;
    }
    return stored;
  }

  async get(key: string) {
    return this.entry(key)?.value ?? null;
  }

  async incr(key: string) {
    return this.add(key, 1);
  }

  async publish(channel: string, message: string) {
    const listeners = this.state.subscriptions.filter((subscription) => subscription.channel === channel);
    for (const subscription of listeners) {
      subscription.handler(message, channel);
    }
    return listeners.length;
  }

  async set(key: string, value: string, ...options: string[]) {
    if (options.includes('NX') && this.entry(key)) {
      return null;
    }

    const ex = options.indexOf('EX');
    const ttl = ex === -1 ? null : Number(options[ex + 1]);
    this.state.keys.set(key, {
      expiresAt: ttl === null ? null : this.state.now() + ttl * 1000,
      value
    });
    return 'OK';
  }

  async subscribe(channel: string, listener: KeyValueMessageHandler) {
    this.state.subscriptions.push({ channel, handler: listener, owner: this });
    return this.state.subscriptions.filter((subscription) => subscription.channel === channel).length;
  }

  async unsubscribe(channel: string) {
    this.state.subscriptions = this.state.subscriptions.filter(
      (subscription) => subscription.owner !== this || subscription.channel !== channel
    );
  }
}

function integer(value: string | null) {
  if (value === null) {
    return 0;
  }
  if (!/^-?\d+$/.test(value)) {
    throw new Error('Value is not an integer');
  }
  return Number(value);
}
