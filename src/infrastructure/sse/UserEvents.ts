import { z } from 'zod';

import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';
import { type IUserEvents, type UserEvent, userEventSchema } from '@/shared/events/UserEvent';

export const userEventsChannel = 'backend:user-events';

const relayedEventSchema = z.compile(
  z.object({
    event: userEventSchema,
    origin: z.string().min(1),
    userIds: z.array(z.string().min(1))
  })
);

type Listener = (event: UserEvent) => void;

/** Delivers events to the open SSE connections of a user, on this instance and, with Valkey, on the others. */
export class UserEvents implements IUserEvents {
  private readonly closers = new Set<() => void>();

  private readonly listeners = new Map<string, Set<Listener>>();

  private relay: ((userIds: string[], event: UserEvent) => Promise<void>) | undefined;

  /** Ends every open connection of this instance. The clients reconnect, to another one when this one is stopping. */
  close() {
    for (const closeConnection of this.closers) {
      closeConnection();
    }
  }

  private deliver(userIds: string[], event: UserEvent) {
    for (const userId of userIds) {
      for (const listener of this.listeners.get(userId) ?? []) {
        listener(event);
      }
    }
  }

  async join(store: IKeyValueStore, origin: string) {
    this.relay = (userIds, event) => store.publish(userEventsChannel, JSON.stringify({ event, origin, userIds }));
    await store.subscribe(userEventsChannel, (raw) => {
      this.receive(raw, origin);
    });
  }

  private receive(raw: string, origin: string) {
    try {
      const message = relayedEventSchema.parse(JSON.parse(raw));
      if (message.origin !== origin) {
        this.deliver(message.userIds, message.event);
      }
    } catch (error) {
      console.error(error);
    }
  }

  send(userIds: string[], event: UserEvent) {
    if (userIds.length === 0) {
      return;
    }
    this.deliver(userIds, event);
    this.relay?.(userIds, event).catch((error: unknown) => {
      console.error('user event publish failed', event.id, error);
    });
  }

  /** Returns the function that ends the subscription. `onClose` runs when the server ends the connection. */
  subscribe(userId: string, listener: Listener, onClose: () => void = () => {}): () => void {
    const listeners = this.listeners.get(userId) ?? new Set();
    listeners.add(listener);
    this.listeners.set(userId, listeners);
    this.closers.add(onClose);
    return () => {
      this.closers.delete(onClose);
      listeners.delete(listener);
      if (listeners.size === 0 && this.listeners.get(userId) === listeners) {
        this.listeners.delete(userId);
      }
    };
  }
}

export const userEvents = new UserEvents();
