import { describe, expect, spyOn, test } from 'bun:test';

import type { Socket } from 'socket.io';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { chatIncomingEvents, chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { type ChatSocketDeps, registerChatSocket, streamRoom } from '@/modules/chat/api/chat.socket';
import { ChatError } from '@/modules/chat/domain/errors/ChatErrors';

const userId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2912';
const streamId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2910';
const SUPERSEDED = { code: 'chat.join.superseded', message: 'Join was replaced' };

type JoinHandler = (data: { streamId: string }, ack?: (payload: Record<string, unknown>) => void) => Promise<void>;
type HistoryGate = {
  reject: (error: unknown) => void;
  resolve: (rows: []) => void;
};

function openSocket() {
  const rooms = new Set<string>();
  const socket = {
    data: {
      accessExpiresAt: Math.floor(Date.now() / 1000) + 60,
      sessionId: 'session',
      userId
    },
    join(room: string) {
      rooms.add(room);
    },
    leave(room: string) {
      rooms.delete(room);
    },
    rooms
  };
  return { rooms, socket: socket as unknown as Socket };
}

function history() {
  const gates: HistoryGate[] = [];
  return {
    execute() {
      return new Promise<[]>((resolve, reject) => {
        gates.push({ reject, resolve });
      });
    },
    gates
  };
}

async function until(ready: () => boolean) {
  for (let attempt = 0; attempt < 20 && !ready(); attempt += 1) {
    await Promise.resolve();
  }
  if (!ready()) {
    throw new Error('timed out');
  }
}

function attach(
  socket: Socket,
  execute: () => Promise<[]>,
  findById: () => Promise<{ status: { value: string } } | null> = async () => ({ status: { value: 'live' } })
) {
  const handlers = new Map<string, JoinHandler>();
  const errors: Record<string, unknown>[] = [];
  const deps = {
    getChatAccess: { execute: async () => ({ blockedUntil: null, canModerate: false }) },
    listRecentChatMessages: { execute },
    streams: { findById }
  } as unknown as ChatSocketDeps;
  const server = {
    emit(_socket: Socket, _event: 'chat:error', payload: { code: string; message: string }) {
      errors.push(payload);
    },
    hasSession() {
      return true;
    },
    isClosed() {
      return false;
    },
    on(_socket: Socket, event: string, handler: JoinHandler) {
      handlers.set(event, handler);
    }
  } as unknown as SocketServer<typeof chatIncomingEvents, typeof chatOutgoingEvents>;
  registerChatSocket(socket, server, deps);
  const call = (event: 'chat:join' | 'chat:leave', ack?: (payload: Record<string, unknown>) => void) => {
    const handler = handlers.get(event);
    if (!handler) {
      throw new Error(`missing ${event}`);
    }
    return handler({ streamId }, ack);
  };
  return { call, errors };
}

describe('chat:join', () => {
  test('rejects a join that leaves while history is loading', async () => {
    const opened = openSocket();
    const reads = history();
    const { call, errors } = attach(opened.socket, reads.execute);
    const joinReplies: Record<string, unknown>[] = [];
    const pending = call('chat:join', (payload) => {
      joinReplies.push(payload);
    });
    await until(() => reads.gates.length === 1);

    const leaveReplies: Record<string, unknown>[] = [];
    call('chat:leave', (payload) => {
      leaveReplies.push(payload);
    });
    reads.gates[0]?.resolve([]);
    await pending;

    expect(joinReplies[0]).toEqual(SUPERSEDED);
    expect(errors[0]).toEqual(SUPERSEDED);
    expect(leaveReplies[0]).toEqual({ streamId });
    expect(opened.rooms.has(streamRoom(streamId))).toBe(false);
  });

  test('keeps the newer join when the older history read fails', async () => {
    const opened = openSocket();
    const reads = history();
    const { call, errors } = attach(opened.socket, reads.execute);
    const firstReplies: Record<string, unknown>[] = [];
    const first = call('chat:join', (payload) => {
      firstReplies.push(payload);
    });
    await until(() => reads.gates.length === 1);
    const secondReplies: Record<string, unknown>[] = [];
    const second = call('chat:join', (payload) => {
      secondReplies.push(payload);
    });
    await until(() => reads.gates.length === 2);
    let reported: unknown;
    const logged = spyOn(console, 'error').mockImplementation((error: unknown) => {
      reported = error;
    });
    try {
      reads.gates[0]?.reject(new Error('database unavailable'));
      await first;
    } finally {
      logged.mockRestore();
    }
    reads.gates[1]?.resolve([]);
    await second;

    expect(firstReplies[0]).toEqual(SUPERSEDED);
    expect(errors[0]).toEqual(SUPERSEDED);
    expect(secondReplies[0]).toEqual({ blockedUntil: null, canModerate: false, messages: [], streamId });
    expect(opened.rooms.has(streamRoom(streamId))).toBe(true);
    expect(reported).toBeInstanceOf(Error);
  });

  test('leaves the room when the only history read fails', async () => {
    const opened = openSocket();
    const reads = history();
    const { call, errors } = attach(opened.socket, reads.execute);
    const replies: Record<string, unknown>[] = [];
    const pending = call('chat:join', (payload) => {
      replies.push(payload);
    });
    await until(() => reads.gates.length === 1);
    let reported: unknown;
    const logged = spyOn(console, 'error').mockImplementation((error: unknown) => {
      reported = error;
    });
    try {
      reads.gates[0]?.reject(new Error('database unavailable'));
      await pending;
    } finally {
      logged.mockRestore();
    }

    expect(replies[0]).toEqual({ code: 'internal', message: 'Internal Server Error' });
    expect(errors[0]).toEqual({ code: 'internal', message: 'Internal Server Error' });
    expect(opened.rooms.has(streamRoom(streamId))).toBe(false);
    expect(reported).toBeInstanceOf(Error);
  });

  test('leaves the room when a newer join finds a stream that is not live', async () => {
    const opened = openSocket();
    const reads = history();
    let finds = 0;
    const { call, errors } = attach(opened.socket, reads.execute, async () => {
      finds += 1;
      return { status: { value: finds === 1 ? 'live' : 'ended' } };
    });
    const firstReplies: Record<string, unknown>[] = [];
    const first = call('chat:join', (payload) => {
      firstReplies.push(payload);
    });
    await until(() => reads.gates.length === 1);
    const secondReplies: Record<string, unknown>[] = [];
    const second = call('chat:join', (payload) => {
      secondReplies.push(payload);
    });
    await second;
    reads.gates[0]?.resolve([]);
    await first;

    expect(secondReplies[0]).toEqual({
      code: 'chat.stream.not_live',
      message: 'Chat is only available while the stream is live'
    });
    expect(errors[0]).toEqual(secondReplies[0]);
    expect(firstReplies[0]).toEqual(SUPERSEDED);
    expect(opened.rooms.has(streamRoom(streamId))).toBe(false);
  });
});

describe('chat:edit', () => {
  const messageId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911';
  const updatedAt = new Date('2026-12-12T12:00:00.000Z');

  function editSocket() {
    const opened = openSocket();
    opened.socket.data.userId = userId;
    const calls: { body: string; messageId: string; streamId: string; userId: string }[] = [];
    const broadcasts: Record<string, unknown>[] = [];
    const handlers = new Map<
      string,
      (data: Record<string, unknown>, ack?: (payload: Record<string, unknown>) => void) => void
    >();
    const errors: Record<string, unknown>[] = [];
    const deps = {
      admission: { allow: async () => true },
      editChatMessage: {
        async execute(
          id: { value: string },
          body: { value: string },
          editor: { value: string },
          stream: { value: string }
        ) {
          calls.push({ body: body.value, messageId: id.value, streamId: stream.value, userId: editor.value });
          return {
            message: {
              body,
              id,
              streamId: stream,
              updatedAt
            }
          };
        }
      }
    } as unknown as ChatSocketDeps;
    const server = {
      emit(_socket: Socket, _event: 'chat:error', payload: { code: string; message: string }) {
        errors.push(payload);
      },
      emitToOthers(_socket: Socket, _room: string, _event: 'chat:edit', payload: Record<string, unknown>) {
        broadcasts.push(payload);
        return true;
      },
      hasSession() {
        return true;
      },
      isClosed() {
        return false;
      },
      on(
        _socket: Socket,
        event: string,
        handler: (data: Record<string, unknown>, ack?: (payload: Record<string, unknown>) => void) => void
      ) {
        handlers.set(event, handler);
      }
    } as unknown as SocketServer<typeof chatIncomingEvents, typeof chatOutgoingEvents>;
    registerChatSocket(opened.socket, server, deps);
    return { broadcasts, calls, errors, handlers, rooms: opened.rooms };
  }

  test('refuses an edit until the socket has joined the stream', () => {
    const { calls, errors, handlers } = editSocket();
    const replies: Record<string, unknown>[] = [];
    const handler = handlers.get('chat:edit');
    handler?.({ body: 'Druga', messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    expect(replies[0]).toEqual({ code: 'chat.room.not_joined', message: 'Join the stream before sending' });
    expect(errors[0]).toEqual(replies[0]);
    expect(calls).toEqual([]);
  });

  test('acknowledges the new body and broadcasts it to the room', async () => {
    const { broadcasts, calls, handlers, rooms } = editSocket();
    rooms.add(streamRoom(streamId));
    const replies: Record<string, unknown>[] = [];
    const handler = handlers.get('chat:edit');
    handler?.({ body: 'Druga', messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    await until(() => replies.length === 1);
    expect(calls).toEqual([{ body: 'Druga', messageId, streamId, userId }]);
    expect(replies[0]).toEqual({
      body: 'Druga',
      id: messageId,
      streamId,
      updatedAt: updatedAt.toISOString()
    });
    expect(broadcasts[0]).toEqual(replies[0]);
  });
});

describe('chat:delete', () => {
  const messageId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911';
  const deletedAt = new Date('2026-12-12T12:00:00.000Z');

  function deleteSocket(
    execute: () => Promise<{
      changed: boolean;
      message: { deletedAt: Date; id: { value: string }; streamId: { value: string } };
    }>
  ) {
    const opened = openSocket();
    opened.socket.data.userId = userId;
    const calls: { messageId: string; streamId: string; userId: string }[] = [];
    const broadcasts: Record<string, unknown>[] = [];
    const handlers = new Map<
      string,
      (data: Record<string, unknown>, ack?: (payload: Record<string, unknown>) => void) => void
    >();
    const errors: Record<string, unknown>[] = [];
    const deps = {
      admission: { allow: async () => true },
      removeChatMessage: {
        async execute(id: { value: string }, actor: { value: string }, stream: { value: string }) {
          calls.push({ messageId: id.value, streamId: stream.value, userId: actor.value });
          return execute();
        }
      }
    } as unknown as ChatSocketDeps;
    const server = {
      emit(_socket: Socket, _event: 'chat:error', payload: { code: string; message: string }) {
        errors.push(payload);
      },
      emitToOthers(_socket: Socket, _room: string, _event: 'chat:delete', payload: Record<string, unknown>) {
        broadcasts.push(payload);
        return true;
      },
      hasSession() {
        return true;
      },
      isClosed() {
        return false;
      },
      on(
        _socket: Socket,
        event: string,
        handler: (data: Record<string, unknown>, ack?: (payload: Record<string, unknown>) => void) => void
      ) {
        handlers.set(event, handler);
      }
    } as unknown as SocketServer<typeof chatIncomingEvents, typeof chatOutgoingEvents>;
    registerChatSocket(opened.socket, server, deps);
    return { broadcasts, calls, errors, handlers, rooms: opened.rooms };
  }

  test('refuses a delete until the socket has joined the stream', () => {
    const { calls, errors, handlers } = deleteSocket(async () => {
      throw new Error('unused');
    });
    const replies: Record<string, unknown>[] = [];
    handlers.get('chat:delete')?.({ messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    expect(replies[0]).toEqual({ code: 'chat.room.not_joined', message: 'Join the stream before sending' });
    expect(errors[0]).toEqual(replies[0]);
    expect(calls).toEqual([]);
  });

  test('acknowledges the deletion and broadcasts it to the room', async () => {
    const { broadcasts, calls, handlers, rooms } = deleteSocket(async () => ({
      changed: true,
      message: {
        deletedAt,
        id: { value: messageId },
        streamId: { value: streamId }
      }
    }));
    rooms.add(streamRoom(streamId));
    const replies: Record<string, unknown>[] = [];
    handlers.get('chat:delete')?.({ messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    await until(() => replies.length === 1);
    expect(calls).toEqual([{ messageId, streamId, userId }]);
    expect(replies[0]).toEqual({
      deletedAt: deletedAt.toISOString(),
      id: messageId,
      streamId
    });
    expect(broadcasts[0]).toEqual(replies[0]);
  });

  test('acknowledges a repeated delete without broadcasting it again', async () => {
    const { broadcasts, handlers, rooms } = deleteSocket(async () => ({
      changed: false,
      message: {
        deletedAt,
        id: { value: messageId },
        streamId: { value: streamId }
      }
    }));
    rooms.add(streamRoom(streamId));
    const replies: Record<string, unknown>[] = [];
    handlers.get('chat:delete')?.({ messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    await until(() => replies.length === 1);
    expect(replies[0]).toEqual({
      deletedAt: deletedAt.toISOString(),
      id: messageId,
      streamId
    });
    expect(broadcasts).toEqual([]);
  });

  test('returns a permission denial to the sender', async () => {
    const { broadcasts, errors, handlers, rooms } = deleteSocket(async () => {
      throw new AuthorizationError('permission.denied');
    });
    rooms.add(streamRoom(streamId));
    const replies: Record<string, unknown>[] = [];
    handlers.get('chat:delete')?.({ messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    await until(() => replies.length === 1);
    expect(replies[0]).toEqual({ code: 'permission.denied', message: 'Permission denied' });
    expect(errors[0]).toEqual(replies[0]);
    expect(broadcasts).toEqual([]);
  });

  test('returns a stream that is not live', async () => {
    const { errors, handlers, rooms } = deleteSocket(async () => {
      throw new ChatError('chat.stream.not_live');
    });
    rooms.add(streamRoom(streamId));
    const replies: Record<string, unknown>[] = [];
    handlers.get('chat:delete')?.({ messageId, streamId }, (payload) => {
      replies.push(payload);
    });
    await until(() => replies.length === 1);
    expect(replies[0]).toEqual({
      code: 'chat.stream.not_live',
      message: 'Chat is only available while the stream is live'
    });
    expect(errors[0]).toEqual(replies[0]);
  });
});

describe('chat:restore', () => {
  const messageId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911';
  const authorId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2913';
  const restoredMessage = {
    authorId: { value: authorId },
    body: { value: 'Pierwsza' },
    createdAt: new Date('2026-12-12T12:00:00.000Z'),
    id: { value: messageId },
    streamId: { value: streamId }
  };

  /** Sends one `chat:restore` and returns what the sender and the room got. */
  async function restore(execute: () => Promise<unknown>, joined = true) {
    const opened = openSocket();
    opened.socket.data.userId = userId;
    if (joined) {
      opened.rooms.add(streamRoom(streamId));
    }
    const calls: string[][] = [];
    const broadcasts: unknown[][] = [];
    const handlers = new Map<string, (data: unknown, ack: (payload: unknown) => void) => void>();
    const deps = {
      admission: { allow: async () => true },
      restoreChatMessage: {
        execute(...ids: { value: string }[]) {
          calls.push(ids.map((id) => id.value));
          return execute();
        }
      }
    } as unknown as ChatSocketDeps;
    const server = {
      emit() {},
      emitToOthers(_socket: Socket, ...broadcast: unknown[]) {
        broadcasts.push(broadcast);
        return true;
      },
      hasSession: () => true,
      isClosed: () => false,
      on(_socket: Socket, event: string, handler: (data: unknown, ack: (payload: unknown) => void) => void) {
        handlers.set(event, handler);
      }
    } as unknown as SocketServer<typeof chatIncomingEvents, typeof chatOutgoingEvents>;
    registerChatSocket(opened.socket, server, deps);
    const reply = await new Promise((resolve) => {
      handlers.get('chat:restore')?.({ messageId, streamId }, resolve);
    });
    return { broadcasts, calls, reply };
  }

  test('sends the whole message to the sender and to the room', async () => {
    const { broadcasts, calls, reply } = await restore(async () => ({ changed: true, message: restoredMessage }));

    expect(calls).toEqual([[messageId, userId, streamId]]);
    expect(reply).toEqual({
      authorId,
      body: 'Pierwsza',
      createdAt: '2026-12-12T12:00:00.000Z',
      id: messageId,
      streamId
    });
    expect(broadcasts).toEqual([[streamRoom(streamId), 'chat:restore', reply]]);
  });

  test('does not broadcast a message that was not deleted', async () => {
    const { broadcasts, reply } = await restore(async () => ({ changed: false, message: restoredMessage }));

    expect(reply).toEqual(expect.objectContaining({ id: messageId }));
    expect(broadcasts).toEqual([]);
  });

  test('returns a permission denial to the sender only', async () => {
    const { broadcasts, reply } = await restore(async () => {
      throw new AuthorizationError('permission.denied');
    });

    expect(reply).toEqual({ code: 'permission.denied', message: 'Permission denied' });
    expect(broadcasts).toEqual([]);
  });

  test('refuses a socket that has not joined the stream', async () => {
    const { calls, reply } = await restore(async () => ({ changed: true, message: restoredMessage }), false);

    expect(reply).toEqual({ code: 'chat.room.not_joined', message: 'Join the stream before sending' });
    expect(calls).toEqual([]);
  });
});

describe('blocking', () => {
  const targetId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2913';
  const channelId = { value: '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2914' };

  /** Sends one event from a joined socket and returns what the sender and the room got. */
  async function send(event: string, data: object, useCases: object) {
    const opened = openSocket();
    opened.rooms.add(streamRoom(streamId));
    const broadcasts: unknown[][] = [];
    const handlers = new Map<string, (data: unknown, ack: (payload: unknown) => void) => void>();
    const server = {
      emit() {},
      emitToOthers(_socket: Socket, ...broadcast: unknown[]) {
        broadcasts.push(broadcast);
        return true;
      },
      hasSession: () => true,
      isClosed: () => false,
      on(_socket: Socket, name: string, handler: (data: unknown, ack: (payload: unknown) => void) => void) {
        handlers.set(name, handler);
      }
    } as unknown as SocketServer<typeof chatIncomingEvents, typeof chatOutgoingEvents>;
    const deps = {
      admission: { allow: async () => true },
      streams: { findById: async () => ({ channelId }) },
      ...useCases
    } as unknown as ChatSocketDeps;
    registerChatSocket(opened.socket, server, deps);
    const reply = await new Promise((resolve) => {
      handlers.get(event)?.({ streamId, userId: targetId, ...data }, resolve);
    });
    return { broadcasts, reply };
  }

  test('tells the room until when the user is blocked', async () => {
    const expiresAt = new Date('2026-12-12T12:10:00.000Z');
    const { broadcasts, reply } = await send(
      'chat:block',
      { seconds: 600 },
      { blockChatUser: { execute: async () => ({ expiresAt }) } }
    );

    expect(reply).toEqual({ expiresAt: expiresAt.toISOString(), streamId, userId: targetId });
    expect(broadcasts).toEqual([[streamRoom(streamId), 'chat:block', reply]]);
  });

  test('blocks on the channel of the stream', async () => {
    const calls: unknown[] = [];
    const blockChatUser = {
      async execute(target: unknown) {
        calls.push(target);
        return { expiresAt: new Date('2026-12-12T12:10:00.000Z') };
      }
    };
    await send('chat:block', { seconds: 600 }, { blockChatUser });

    expect(calls).toEqual([channelId]);
  });

  test('reports a stream that does not exist', async () => {
    const { broadcasts, reply } = await send(
      'chat:unblock',
      {},
      { streams: { findById: async () => null }, unblockChatUser: { execute: async () => ({ changed: true }) } }
    );

    expect(reply).toEqual(expect.objectContaining({ code: 'chat.stream.not_found' }));
    expect(broadcasts).toEqual([]);
  });

  test('rejects an invalid length before the use case runs', async () => {
    let runs = 0;
    const blockChatUser = {
      async execute() {
        runs += 1;
      }
    };
    const { broadcasts, reply } = await send('chat:block', { seconds: 1 }, { blockChatUser });

    expect(reply).toEqual(expect.objectContaining({ code: 'chat.block.duration.invalid' }));
    expect(runs).toBe(0);
    expect(broadcasts).toEqual([]);
  });

  test('broadcasts an unblock only when there was a block', async () => {
    const unblock = (changed: boolean) =>
      send('chat:unblock', {}, { unblockChatUser: { execute: async () => ({ changed }) } });

    expect((await unblock(false)).broadcasts).toEqual([]);
    expect((await unblock(true)).broadcasts).toEqual([
      [streamRoom(streamId), 'chat:unblock', { streamId, userId: targetId }]
    ]);
  });
});
