import { type UserEvent } from '@/shared/events/UserEvent';

type Listener = (event: UserEvent) => void;

/** The open SSE connections of this instance. The other instances are reached through DomainEvents. */
export class UserEvents {
  /** What ends each connection, with the session it belongs to. */
  private readonly closers = new Map<() => void, string>();

  private readonly listeners = new Map<string, Set<Listener>>();

  /** Ends every open connection of this instance. The clients reconnect, to another one when this one is stopping. */
  close() {
    for (const closeConnection of this.closers.keys()) {
      closeConnection();
    }
  }

  closeSession(sessionId: string) {
    for (const [closeConnection, owner] of this.closers) {
      if (owner === sessionId) {
        closeConnection();
      }
    }
  }

  get connections() {
    return this.closers.size;
  }

  /** Runs when the server ends the connection. Returns the function that forgets it. */
  onClose(sessionId: string, closeConnection: () => void): () => void {
    this.closers.set(closeConnection, sessionId);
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

  /** Returns the function that ends the subscription. */
  subscribe(userId: string, listener: Listener): () => void {
    const listeners = this.listeners.get(userId) ?? new Set();
    listeners.add(listener);
    this.listeners.set(userId, listeners);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && this.listeners.get(userId) === listeners) {
        this.listeners.delete(userId);
      }
    };
  }
}

export const userEvents = new UserEvents();

/** For the pages with alerts, which anybody can open. They belong to the streamer, not to a session. */
export const alertEvents = new UserEvents();

/** The same for the pages with the chat. */
export const chatOverlayEvents = new UserEvents();
