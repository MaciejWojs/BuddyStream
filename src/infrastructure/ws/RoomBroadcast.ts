import { z } from 'zod';

import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';

export const realtimeChannel = 'backend:realtime';

const realtimeMessageSchema = z.compile(
  z.discriminatedUnion('kind', [
    z.object({
      data: z.unknown(),
      event: z.string().min(1),
      kind: z.literal('room'),
      origin: z.string().min(1),
      room: z.string().min(1)
    }),
    z.object({
      kind: z.literal('session-end'),
      origin: z.string().min(1),
      sessionId: z.string().min(1)
    })
  ])
);

type RealtimeMessage = z.infer<typeof realtimeMessageSchema>;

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
    const result = realtimeMessageSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
