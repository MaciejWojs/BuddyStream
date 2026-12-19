import { z } from 'zod';

import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';
import {
  type DomainEvent,
  type DomainEventName,
  domainEvents,
  type IDomainEvents
} from '@/shared/domain/events/domainEvents';

export const domainEventsChannel = 'backend:domain-events';

const envelopeSchema = z.compile(
  z.object({
    event: z.unknown(),
    name: z.enum(Object.keys(domainEvents) as [DomainEventName, ...DomainEventName[]]),
    origin: z.string().min(1)
  })
);

type Handler<K extends DomainEventName> = (event: DomainEvent<K>) => Promise<void> | void;

type AnyHandler = { everyInstance: boolean; run: (event: unknown) => Promise<void> | void };

/** Not the EventEmitter of node:events: there a handler that throws breaks the use case, and async ones are not awaited. */
export class DomainEvents implements IDomainEvents {
  private readonly handlers = new Map<DomainEventName, AnyHandler[]>();

  private relay: ((name: DomainEventName, event: unknown) => Promise<void>) | undefined;

  private add(name: DomainEventName, handler: AnyHandler) {
    this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
  }

  async join(store: IKeyValueStore, origin: string) {
    this.relay = (name, event) => store.publish(domainEventsChannel, JSON.stringify({ event, name, origin }));
    await store.subscribe(domainEventsChannel, (raw) => {
      void this.receive(raw, origin);
    });
  }

  /** Runs only on the instance where the event happened. */
  on<K extends DomainEventName>(name: K, handler: Handler<K>) {
    this.add(name, { everyInstance: false, run: handler as AnyHandler['run'] });
  }

  /** Runs on every instance, so it may reach only the clients of its own. */
  onEveryInstance<K extends DomainEventName>(name: K, handler: Handler<K>) {
    this.add(name, { everyInstance: true, run: handler as AnyHandler['run'] });
  }

  async publish<K extends DomainEventName>(name: K, event: DomainEvent<K>) {
    const schema: z.ZodType = domainEvents[name];
    const encoded = schema.safeEncode(event);
    if (!encoded.success) {
      console.error(`Rejected domain event ${name}`, encoded.error);
      return;
    }
    const handlers = this.handlers.get(name) ?? [];
    if (handlers.some(({ everyInstance }) => everyInstance)) {
      // Not awaited: without a connection to Valkey it would keep the user waiting.
      void this.relay?.(name, encoded.data).catch((error: unknown) => {
        console.error(`${name} did not reach the other instances`, error);
      });
    }
    await this.run(name, handlers, event);
  }

  private async receive(raw: string, self: string) {
    try {
      const { event, name, origin } = envelopeSchema.parse(JSON.parse(raw));
      if (origin === self) {
        return;
      }
      const schema: z.ZodType = domainEvents[name];
      const handlers = (this.handlers.get(name) ?? []).filter(({ everyInstance }) => everyInstance);
      await this.run(name, handlers, schema.decode(event));
    } catch (error) {
      console.error('Rejected domain event from another instance', error);
    }
  }

  private async run(name: DomainEventName, handlers: AnyHandler[], event: unknown) {
    // The async callback also turns a synchronous throw into a rejection.
    const results = await Promise.allSettled(handlers.map(async (handler) => handler.run(event)));
    for (const result of results) {
      if (result.status === 'rejected') {
        console.error(`${name} handler failed`, result.reason);
      }
    }
  }
}
