import { type IKeyValueClient, type KeyValueMessageHandler } from '@/infrastructure/key-value/IKeyValueClient';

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
  private readonly channels = new Map<string, Set<KeyValueMessageHandler>>();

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

  private attach() {
    for (const [channel, listeners] of this.channels) {
      for (const listener of listeners) {
        this.state.subscriptions.push({ channel, handler: listener, owner: this });
      }
    }
  }

  close() {
    this.detach();
    this.channels.clear();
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

  private detach() {
    this.state.subscriptions = this.state.subscriptions.filter((subscription) => subscription.owner !== this);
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

  async expire(key: string, seconds: number) {
    const current = this.entry(key);
    if (!current) {
      return 0;
    }
    current.expiresAt = this.state.now() + seconds * 1000;
    return 1;
  }

  async get(key: string) {
    return this.entry(key)?.value ?? null;
  }

  async hdel(key: string, field: string) {
    const current = this.entry(key);
    const { [field]: removed, ...rest } = fields(current);
    if (current) {
      current.value = JSON.stringify(rest);
    }
    return removed === undefined ? 0 : 1;
  }

  async hgetall(key: string) {
    return fields(this.entry(key));
  }

  async hset(key: string, field: string, value: string) {
    const current = this.entry(key);
    const before = fields(current);
    this.state.keys.set(key, {
      expiresAt: current?.expiresAt ?? null,
      value: JSON.stringify({ ...before, [field]: value })
    });
    return field in before ? 0 : 1;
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
    const listeners = this.channels.get(channel) ?? new Set<KeyValueMessageHandler>();
    listeners.add(listener);
    this.channels.set(channel, listeners);
    this.detach();
    this.attach();
    return this.state.subscriptions.filter((subscription) => subscription.channel === channel).length;
  }

  async unsubscribe(channel: string) {
    this.channels.delete(channel);
    this.detach();
    this.attach();
  }
}

/** A hash is kept as JSON. */
function fields(entry: Entry | null): Record<string, string> {
  return entry ? JSON.parse(entry.value) : {};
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
