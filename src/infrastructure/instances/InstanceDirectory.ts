import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';

export const instanceChannel = 'backend:instances';

type InstanceMessage = {
  id: string;
  kind: 'bye' | 'hello' | 'here';
};

export class InstanceDirectory {
  private readonly ids = new Set<string>();

  private left = false;

  constructor(
    private readonly store: IKeyValueStore,
    readonly id: string
  ) {}

  private async announce() {
    if (this.left) {
      return;
    }
    await this.store.publish(instanceChannel, JSON.stringify({ id: this.id, kind: 'hello' }));
  }

  async join() {
    this.left = false;
    this.ids.add(this.id);
    await this.store.subscribe(instanceChannel, (message) => {
      void this.receive(message);
    });
    await this.announce();
    this.store.onReady(() => {
      void this.announce();
    });
  }

  async leave() {
    this.left = true;
    await this.store.publish(instanceChannel, JSON.stringify({ id: this.id, kind: 'bye' }));
    this.ids.clear();
    await this.store.unsubscribe(instanceChannel);
  }

  list() {
    return [...this.ids].sort((a, b) => a.localeCompare(b));
  }

  private async receive(raw: string) {
    const message = parse(raw);
    if (!message || this.left) {
      return;
    }
    if (message.kind === 'bye') {
      this.ids.delete(message.id);
      return;
    }
    this.ids.add(message.id);
    if (message.kind === 'hello' && message.id !== this.id) {
      await this.store.publish(instanceChannel, JSON.stringify({ id: this.id, kind: 'here' }));
    }
  }
}

function parse(raw: string): InstanceMessage | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) {
      return null;
    }
    if (!('kind' in value) || !('id' in value)) {
      return null;
    }
    if ((value.kind !== 'hello' && value.kind !== 'here' && value.kind !== 'bye') || typeof value.id !== 'string') {
      return null;
    }
    if (value.id.length === 0) {
      return null;
    }
    return { id: value.id, kind: value.kind };
  } catch {
    return null;
  }
}
