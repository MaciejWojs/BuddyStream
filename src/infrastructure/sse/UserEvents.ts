import { type UserEvent } from '@/shared/events/UserEvent';

type Listener = (event: UserEvent) => void;

/** The open SSE connections of this instance. The other instances are reached through DomainEvents. */
export class UserEvents {
  private readonly closers = new Set<() => void>();

  private readonly listeners = new Map<string, Set<Listener>>();

  /** Ends every open connection of this instance. The clients reconnect, to another one when this one is stopping. */
  close() {
    for (const closeConnection of this.closers) {
      closeConnection();
    }
  }

  /** Runs when the server ends the connections. Returns the function that forgets it. */
  onClose(closeConnection: () => void): () => void {
    this.closers.add(closeConnection);
    return () => {
      this.closers.delete(closeConnection);
    };
  }

  send(userIds: string[], event: UserEvent) {
    for (const userId of userIds) {
      for (const listener of this.listeners.get(userId) ?? []) {
        listener(event);
      }
    }
  }

  /** Returns the function that ends the subscription. `onClose` runs when the server ends the connection. */
  subscribe(userId: string, listener: Listener, onClose: () => void = () => {}): () => void {
    const listeners = this.listeners.get(userId) ?? new Set();
    listeners.add(listener);
    this.listeners.set(userId, listeners);
    const forget = this.onClose(onClose);
    return () => {
      forget();
      listeners.delete(listener);
      if (listeners.size === 0 && this.listeners.get(userId) === listeners) {
        this.listeners.delete(userId);
      }
    };
  }
}

export const userEvents = new UserEvents();
