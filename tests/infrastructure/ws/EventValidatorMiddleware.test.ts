import { describe, expect, test } from 'bun:test';

import { randomUUIDv7 } from 'bun';

import { EventValidatorMiddleware } from '@/infrastructure/ws/middleware/EventValidatorMiddleware';
import { authIncomingEvents } from '@/modules/auth/api/auth.events';
import { chatIncomingEvents } from '@/modules/chat/api/chat.events';
import { type SocketMiddlewareParams } from '@/shared/types/ws';

const streamId = randomUUIDv7();

function validate(eventName: string, data: unknown) {
  const acked: Record<string, unknown>[] = [];
  const packet = [
    eventName,
    data,
    (payload: Record<string, unknown>) => {
      acked.push(payload);
    }
  ] as unknown as SocketMiddlewareParams[0];
  let continued = false;
  new EventValidatorMiddleware({ ...authIncomingEvents, ...chatIncomingEvents }).use(packet, () => {
    continued = true;
  });
  return { acked, continued, payload: packet[1] };
}

describe('EventValidatorMiddleware', () => {
  test('rejects an unknown event', () => {
    const { acked, continued } = validate('chat:unknown', { streamId });
    expect(continued).toBe(false);
    expect(acked).toEqual([{ code: 'chat.payload.invalid', message: 'Invalid payload' }]);
  });

  test('rejects a payload that is missing fields', () => {
    const { acked, continued } = validate('chat:send', { streamId });
    expect(continued).toBe(false);
    expect(acked).toEqual([{ code: 'chat.payload.invalid', message: 'Invalid payload' }]);
  });

  test('keeps only the fields declared by the schema', () => {
    const { acked, continued, payload } = validate('chat:send', { body: 'hi', extra: true, streamId });
    expect(continued).toBe(true);
    expect(acked).toEqual([]);
    expect(payload).toEqual({ body: 'hi', streamId });
  });

  test('rejects a body that is longer than the chat limit', () => {
    const { acked, continued } = validate('chat:send', { body: 'a'.repeat(501), streamId });
    expect(continued).toBe(false);
    expect(acked).toEqual([{ code: 'chat.payload.invalid', message: 'Invalid payload' }]);
  });

  test('rejects an auth payload with its own code', () => {
    const { acked, continued } = validate('auth:extend', {});
    expect(continued).toBe(false);
    expect(acked).toEqual([{ code: 'auth.payload.invalid', message: 'Invalid payload' }]);
  });

  test('rejects an edit payload with the chat code', () => {
    const { acked, continued } = validate('message:edit', { streamId });
    expect(continued).toBe(false);
    expect(acked).toEqual([{ code: 'chat.payload.invalid', message: 'Invalid payload' }]);
  });

  test('rejects a name outside chat and auth', () => {
    const { acked, continued } = validate('nope', {});
    expect(continued).toBe(false);
    expect(acked).toEqual([{ code: 'socket.payload.invalid', message: 'Invalid payload' }]);
  });
});
