import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';

export const realtimeChannel = 'backend:realtime';

type RoomMessage = {
  data: unknown;
  event: string;
  kind: 'room';
  origin: string;
  room: string;
};

type SessionEndMessage = {
  kind: 'session-end';
  origin: string;
  sessionId: string;
};

type RealtimeMessage = RoomMessage | SessionEndMessage;

export class RoomBroadcast {
  constructor(
    private readonly store: IKeyValueStore,
    private readonly origin: string,
    private readonly deliver: (room: string, event: string, data: unknown) => void,
    private readonly endSession: (sessionId: string) => void
  ) {}

  async join() {
    await this.store.subscribe(realtimeChannel, (message) => {
      this.receive(message);
    });
  }

  async leave() {
    await this.store.unsubscribe(realtimeChannel);
  }

  async publish(room: string, event: string, data: unknown) {
    await this.store.publish(realtimeChannel, JSON.stringify({ data, event, kind: 'room', origin: this.origin, room }));
  }

  async publishSessionEnd(sessionId: string) {
    await this.store.publish(realtimeChannel, JSON.stringify({ kind: 'session-end', origin: this.origin, sessionId }));
  }

  private receive(raw: string) {
    try {
      const message = parse(raw);
      if (!message || message.origin === this.origin) {
        return;
      }
      if (message.kind === 'session-end') {
        this.endSession(message.sessionId);
        return;
      }
      this.deliver(message.room, message.event, message.data);
    } catch (error) {
      console.error(error);
    }
  }
}

function parse(raw: string): RealtimeMessage | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) {
      return null;
    }
    if (!('origin' in value) || typeof value.origin !== 'string' || value.origin.length === 0) {
      return null;
    }
    if (!('kind' in value) || typeof value.kind !== 'string') {
      return null;
    }
    if (value.kind === 'session-end') {
      if (!('sessionId' in value) || typeof value.sessionId !== 'string' || value.sessionId.length === 0) {
        return null;
      }
      return { kind: 'session-end', origin: value.origin, sessionId: value.sessionId };
    }
    if (value.kind !== 'room') {
      return null;
    }
    if (!('data' in value) || !('event' in value) || !('room' in value)) {
      return null;
    }
    if (typeof value.event !== 'string' || typeof value.room !== 'string') {
      return null;
    }
    if (value.event.length === 0 || value.room.length === 0) {
      return null;
    }
    return { data: value.data, event: value.event, kind: 'room', origin: value.origin, room: value.room };
  } catch {
    return null;
  }
}
