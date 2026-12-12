import type { z } from 'zod';

import { type SocketMiddlewareParams } from '@/shared/types/ws';

import { BaseMiddleware } from './BaseMiddleware';

const RESERVED_EVENTS = new Set(['connection', 'disconnect', 'error']);
const INVALID_PAYLOAD = 'Invalid payload';

export class EventValidatorMiddleware<Incoming extends Record<string, z.ZodType>> extends BaseMiddleware {
  constructor(private readonly incoming: Incoming) {
    super();
  }

  override use(...args: SocketMiddlewareParams): void {
    const [packet, next] = args;
    const [eventName, data] = packet;
    if (typeof eventName !== 'string' || RESERVED_EVENTS.has(eventName)) {
      next();
      return;
    }

    const ack = acknowledgement(packet);
    const schema = Object.hasOwn(this.incoming, eventName) ? this.incoming[eventName as keyof Incoming] : undefined;
    const result = schema?.safeParse(data);
    if (!result?.success) {
      ack?.({ code: payloadCode(eventName), message: INVALID_PAYLOAD });
      return;
    }

    packet[1] = result.data;
    next();
  }
}

function acknowledgement(packet: ReadonlyArray<unknown>): ((payload: Record<string, unknown>) => void) | undefined {
  const last = packet.at(-1);
  return typeof last === 'function' ? (last as (payload: Record<string, unknown>) => void) : undefined;
}

function payloadCode(eventName: string): string {
  const scope = eventName.slice(0, eventName.indexOf(':'));
  if (scope === 'chat' || scope === 'message') {
    return 'chat.payload.invalid';
  }
  if (scope === 'auth') {
    return 'auth.payload.invalid';
  }
  return 'socket.payload.invalid';
}
