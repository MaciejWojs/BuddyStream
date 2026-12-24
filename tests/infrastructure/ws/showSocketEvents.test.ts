import { describe, expect, test } from 'bun:test';

import { randomUUIDv7 } from 'bun';
import { z } from 'zod';

import { inspectSocketEvents, showSocketEvents } from '@/infrastructure/ws/showSocketEvents';
import { authAckEvents, authIncomingEvents } from '@/modules/auth/api/auth.events';
import { chatAckEvents, chatIncomingEvents, chatOutgoingEvents } from '@/modules/chat/api/chat.events';

const sampleEvents = {
  ack: {
    'auth:extend': z.object({ exp: z.number() }),
    'chat:join': z.object({ streamId: z.string() }),
    orphan: z.object({})
  },
  incoming: {
    'auth:extend': z.object({ accessToken: z.string() }),
    'chat:join': z.object({ streamId: z.string() }),
    'chat:send': z.object({ body: z.string() })
  },
  outgoing: {
    'chat:error': z.object({ code: z.string() }),
    'chat.message.sent': z.object({ id: z.string() })
  }
};

function capture(show: () => void): string[] {
  const lines: string[] = [];
  const log = console.log;
  console.log = (...args: unknown[]) => {
    lines.push(args.map(String).join(' '));
  };
  try {
    show();
  } finally {
    console.log = log;
  }
  return lines;
}

describe('inspectSocketEvents', () => {
  test('lists an acknowledgement after its event, then outgoing responses', () => {
    expect(inspectSocketEvents(sampleEvents)).toEqual([
      { direction: 'IN', name: 'auth:extend' },
      { direction: 'ACK', name: 'auth:extend' },
      { direction: 'IN', name: 'chat:join' },
      { direction: 'ACK', name: 'chat:join' },
      { direction: 'IN', name: 'chat:send' },
      { direction: 'ACK', name: 'orphan' },
      { direction: 'OUT', name: 'chat:error' },
      { direction: 'OUT', name: 'chat.message.sent' }
    ]);
  });

  test('lists the registered socket contract', () => {
    expect(
      inspectSocketEvents({
        ack: { ...authAckEvents, ...chatAckEvents },
        incoming: { ...authIncomingEvents, ...chatIncomingEvents },
        outgoing: { ...chatOutgoingEvents }
      })
    ).toEqual([
      { direction: 'IN', name: 'auth:extend' },
      { direction: 'ACK', name: 'auth:extend' },
      { direction: 'IN', name: 'chat:join' },
      { direction: 'ACK', name: 'chat:join' },
      { direction: 'IN', name: 'chat:leave' },
      { direction: 'ACK', name: 'chat:leave' },
      { direction: 'IN', name: 'chat:send' },
      { direction: 'ACK', name: 'chat:send' },
      { direction: 'IN', name: 'chat:edit' },
      { direction: 'ACK', name: 'chat:edit' },
      { direction: 'IN', name: 'chat:delete' },
      { direction: 'ACK', name: 'chat:delete' },
      { direction: 'IN', name: 'chat:restore' },
      { direction: 'ACK', name: 'chat:restore' },
      { direction: 'IN', name: 'chat:block' },
      { direction: 'ACK', name: 'chat:block' },
      { direction: 'IN', name: 'chat:unblock' },
      { direction: 'ACK', name: 'chat:unblock' },
      { direction: 'IN', name: 'chat:moderation' },
      { direction: 'ACK', name: 'chat:moderation' },
      { direction: 'IN', name: 'chat:react' },
      { direction: 'ACK', name: 'chat:react' },
      { direction: 'OUT', name: 'chat:error' },
      { direction: 'OUT', name: 'chat.message.sent' },
      { direction: 'OUT', name: 'chat.message.edited' },
      { direction: 'OUT', name: 'chat.message.deleted' },
      { direction: 'OUT', name: 'chat.message.restored' },
      { direction: 'OUT', name: 'chat.block.placed' },
      { direction: 'OUT', name: 'chat.block.lifted' },
      { direction: 'OUT', name: 'chat.reactions.changed' },
      { direction: 'OUT', name: 'chat.permissions.changed' }
    ]);
  });
});

describe('showSocketEvents', () => {
  test('aligns directions the same way Hono aligns methods', () => {
    const lines = capture(() => {
      showSocketEvents(sampleEvents, { colorize: false });
    });
    expect(lines).toEqual([
      'IN   auth:extend',
      'ACK  auth:extend',
      'IN   chat:join',
      'ACK  chat:join',
      'IN   chat:send',
      'ACK  orphan',
      'OUT  chat:error',
      'OUT  chat.message.sent'
    ]);
  });

  test('colors only the direction label', () => {
    const lines = capture(() => {
      showSocketEvents({ incoming: { 'chat:send': z.object({}) }, outgoing: {} }, { colorize: true });
    });
    expect(lines).toEqual(['\x1b[32mIN\x1b[0m  chat:send']);
  });
});

describe('socket acknowledgements', () => {
  const streamId = randomUUIDv7();
  const authorId = randomUUIDv7();
  const message = {
    author: { avatar_key: null, avatar_placeholder: null, id: authorId, username: 'bob' },
    authorId,
    body: 'hi',
    createdAt: '2026-12-12T12:00:00.000Z',
    id: randomUUIDv7(),
    streamId
  };

  test('accepts the auth:extend expiry and an error', () => {
    expect(authAckEvents['auth:extend'].safeParse({ exp: 1_700_000_000 }).success).toBe(true);
    expect(
      authAckEvents['auth:extend'].safeParse({ code: 'auth.rate_limited', message: 'Too many session extensions' })
        .success
    ).toBe(true);
    expect(authAckEvents['auth:extend'].safeParse({ exp: 'soon' }).success).toBe(false);
  });

  test('accepts chat acknowledgements and their errors', () => {
    expect(
      chatAckEvents['chat:join'].safeParse({
        blockedUntil: null,
        canBlock: false,
        canDelete: false,
        canRestore: false,
        messages: [message],
        reactions: { dislikes: 0, likes: 1, own: 'like' },
        streamId
      }).success
    ).toBe(true);
    expect(chatAckEvents['chat:leave'].safeParse({ streamId }).success).toBe(true);
    expect(chatAckEvents['chat:send'].safeParse({ id: message.id }).success).toBe(true);
    expect(
      chatAckEvents['chat:send'].safeParse({ code: 'chat.room.not_joined', message: 'Join the stream' }).success
    ).toBe(true);
    expect(chatAckEvents['chat:join'].safeParse({ messages: [], streamId: 'not-a-uuid' }).success).toBe(false);
    expect(
      chatAckEvents['chat:edit'].safeParse({
        body: 'edited',
        id: message.id,
        streamId,
        updatedAt: message.createdAt
      }).success
    ).toBe(true);
    expect(
      chatAckEvents['chat:edit'].safeParse({ code: 'chat.message.not_found', message: 'Chat message not found' })
        .success
    ).toBe(true);
    expect(
      chatAckEvents['chat:delete'].safeParse({
        deletedAt: message.createdAt,
        id: message.id,
        streamId
      }).success
    ).toBe(true);
    expect(
      chatAckEvents['chat:delete'].safeParse({ code: 'permission.denied', message: 'Permission denied' }).success
    ).toBe(true);
  });
});
