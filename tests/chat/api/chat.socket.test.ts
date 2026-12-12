import { describe, expect, spyOn, test } from 'bun:test';

import type { Socket } from 'socket.io';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { chatIncomingEvents, chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { type ChatSocketDeps, registerChatSocket, streamRoom } from '@/modules/chat/api/chat.socket';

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
      userId: 'user'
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
    expect(secondReplies[0]).toEqual({ messages: [], streamId });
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
