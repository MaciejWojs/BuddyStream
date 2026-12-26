import { describe, expect, spyOn, test } from 'bun:test';

import { randomUUIDv7 } from 'bun';
import { sign as signJwt } from 'hono/jwt';
import type { Socket } from 'socket.io';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { SocketServer } from '@/infrastructure/ws/SocketServer';
import { authIncomingEvents } from '@/modules/auth/api/auth.events';
import { chatOutgoingEvents } from '@/modules/chat/api/chat.events';

const secret = EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET');

function server(sessionActive: (sessionId: string) => Promise<boolean> = async () => true) {
  return new SocketServer({ incoming: authIncomingEvents, outgoing: chatOutgoingEvents }, sessionActive);
}

function connected(userId: string, sessionId: string, exp: number) {
  const handlers = new Map<string, () => void>();
  const socket = {
    data: { accessExpiresAt: exp, sessionId, userId },
    disconnect() {
      handlers.get('disconnect')?.();
    },
    on(event: string, handler: () => void) {
      handlers.set(event, handler);
    }
  };
  return socket as unknown as Socket;
}

function future() {
  return Math.floor(Date.now() / 1000) + 60;
}

describe('SocketServer session', () => {
  test('replaces the expiry only when the token belongs to the same user and session', async () => {
    const sockets = server();
    const userId = randomUUIDv7();
    const sessionId = randomUUIDv7();
    const socket = connected(userId, sessionId, Math.floor(Date.now() / 1000) + 30);
    const nextExp = Math.floor(Date.now() / 1000) + 120;
    const accessToken = await signJwt(
      { exp: nextExp, sid: sessionId, sub: userId },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );

    expect(await sockets.replaceAccessToken(socket, accessToken)).toBe('extended');
    expect(socket.data.accessExpiresAt).toBe(nextExp);

    const other = await signJwt(
      { exp: nextExp, sid: sessionId, sub: randomUUIDv7() },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );
    expect(await sockets.replaceAccessToken(socket, other)).toBe('invalid');
    expect(socket.data.accessExpiresAt).toBe(nextExp);

    const withoutSession = await signJwt({ exp: nextExp, sub: userId }, secret, APP_CONFIG.security.jwt_algorithm);
    expect(await sockets.replaceAccessToken(socket, withoutSession)).toBe('invalid');
    expect(socket.data.sessionId).toBe(sessionId);
  });

  test('moves the socket onto the session from the replacement token', async () => {
    const sockets = server();
    const userId = randomUUIDv7();
    const sessionId = randomUUIDv7();
    const nextSession = randomUUIDv7();
    let closed = 0;
    const socket = connected(userId, sessionId, future());
    socket.disconnect = () => {
      closed += 1;
      return socket;
    };
    sockets.attach(socket);
    const nextExp = Math.floor(Date.now() / 1000) + 120;
    const accessToken = await signJwt(
      { exp: nextExp, sid: nextSession, sub: userId },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );

    expect(await sockets.replaceAccessToken(socket, accessToken)).toBe('extended');
    sockets.disconnectSession(sessionId);
    expect(closed).toBe(0);
    sockets.disconnectSession(nextSession);
    expect(closed).toBe(1);
  });

  test('closes only the sockets of the ended session', () => {
    const sockets = server();
    const userId = randomUUIDv7();
    const phone = randomUUIDv7();
    const computer = randomUUIDv7();
    let phoneClosed = 0;
    let computerClosed = 0;
    const phoneSocket = connected(userId, phone, future());
    const phoneAgain = connected(userId, phone, future());
    const computerSocket = connected(userId, computer, future());
    phoneSocket.disconnect = () => {
      phoneClosed += 1;
      return phoneSocket;
    };
    phoneAgain.disconnect = () => {
      phoneClosed += 1;
      return phoneAgain;
    };
    computerSocket.disconnect = () => {
      computerClosed += 1;
      return computerSocket;
    };
    sockets.attach(phoneSocket);
    sockets.attach(phoneAgain);
    sockets.attach(computerSocket);

    sockets.disconnectSession(phone);

    expect(phoneClosed).toBe(2);
    expect(computerClosed).toBe(0);
  });

  test('forgets a socket whose access token is already expired', () => {
    const sockets = server();
    const sessionId = randomUUIDv7();
    let closed = 0;
    const socket = connected(randomUUIDv7(), sessionId, Math.floor(Date.now() / 1000) - 1);
    const disconnect = socket.disconnect.bind(socket);
    socket.disconnect = () => {
      closed += 1;
      disconnect();
      return socket;
    };

    sockets.attach(socket);
    sockets.disconnectSession(sessionId);

    expect(closed).toBe(1);
  });

  test('rejects an expired replacement token', async () => {
    const sockets = server();
    const userId = randomUUIDv7();
    const sessionId = randomUUIDv7();
    const socket = connected(userId, sessionId, Math.floor(Date.now() / 1000) + 30);
    const accessToken = await signJwt(
      { exp: Math.floor(Date.now() / 1000) - 10, sid: sessionId, sub: userId },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );

    expect(await sockets.replaceAccessToken(socket, accessToken)).toBe('invalid');
    expect(socket.data.accessExpiresAt).not.toBe(Math.floor(Date.now() / 1000) - 10);
  });

  test('does not move the socket onto an inactive session', async () => {
    const userId = randomUUIDv7();
    const sessionId = randomUUIDv7();
    const nextSession = randomUUIDv7();
    const sockets = server(async (id) => id !== nextSession);
    const exp = Math.floor(Date.now() / 1000) + 30;
    let closed = 0;
    const socket = connected(userId, sessionId, exp);
    const disconnect = socket.disconnect.bind(socket);
    socket.disconnect = () => {
      closed += 1;
      disconnect();
      return socket;
    };
    sockets.attach(socket);
    const accessToken = await signJwt(
      { exp: Math.floor(Date.now() / 1000) + 120, sid: nextSession, sub: userId },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );

    expect(await sockets.replaceAccessToken(socket, accessToken)).toBe('inactive');
    expect(socket.data.sessionId).toBe(sessionId);
    expect(socket.data.accessExpiresAt).toBe(exp);
    sockets.disconnectSession(nextSession);
    expect(closed).toBe(0);
    sockets.disconnectSession(sessionId);
    expect(closed).toBe(1);
  });

  test('keeps the current session when the activity check fails', async () => {
    const userId = randomUUIDv7();
    const sessionId = randomUUIDv7();
    const sockets = server(async () => {
      throw new Error('database unavailable');
    });
    const exp = Math.floor(Date.now() / 1000) + 30;
    const socket = connected(userId, sessionId, exp);
    const accessToken = await signJwt(
      { exp: Math.floor(Date.now() / 1000) + 120, sid: sessionId, sub: userId },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );
    let reported: unknown;
    const logged = spyOn(console, 'error').mockImplementation((error: unknown) => {
      reported = error;
    });
    try {
      expect(await sockets.replaceAccessToken(socket, accessToken)).toBe('invalid');
    } finally {
      logged.mockRestore();
    }

    expect(reported).toBeInstanceOf(Error);
    expect(socket.data.sessionId).toBe(sessionId);
    expect(socket.data.accessExpiresAt).toBe(exp);
  });
});

describe('SocketServer.emitToRoom', () => {
  const message = { streamId: randomUUIDv7(), userId: randomUUIDv7() };

  function recordingServer() {
    const sockets = server();
    const local: [leftOut: string, room: string, event: string][] = [];
    const to = (leftOut: string) => (room: string) => ({
      emit(event: string) {
        local.push([leftOut, room, event]);
      }
    });
    Object.assign(sockets, { io: { to: to('nobody') } });
    let incoming: ((data: unknown) => void) | undefined;
    const socket = {
      on(_event: string, handler: (data: unknown) => void) {
        incoming = handler;
      },
      to: to('sender')
    } as unknown as Socket;
    return { local, receive: () => incoming?.({}), socket, sockets };
  }

  test('reaches the whole room', () => {
    const { local, sockets } = recordingServer();

    sockets.emitToRoom('room', 'chat.block.lifted', message);

    expect(local).toEqual([['nobody', 'room', 'chat.block.lifted']]);
  });

  test('leaves out the socket whose event is being handled, also after an await, and nobody else', async () => {
    const { local, receive, socket, sockets } = recordingServer();
    const gate = Promise.withResolvers<void>();
    const handled = Promise.withResolvers<void>();
    sockets.on(socket, 'auth:extend', async () => {
      await gate.promise;
      sockets.emitToRoom('room', 'chat.block.lifted', message);
      handled.resolve();
    });

    receive();
    // An HTTP request in the meantime has no socket to leave out.
    sockets.emitToRoom('other', 'chat.block.lifted', message);
    gate.resolve();
    await handled.promise;

    expect(local).toEqual([
      ['nobody', 'other', 'chat.block.lifted'],
      ['sender', 'room', 'chat.block.lifted']
    ]);
  });
});

describe('SocketServer.emitToUser', () => {
  test('reaches the user in every tab with the room open, and nobody else', () => {
    const sockets = server();
    const userId = randomUUIDv7();
    const reached: string[] = [];
    const tab = (name: string, owner: string, room: string) => ({
      data: { userId: owner },
      emit: () => reached.push(name),
      rooms: new Set([room])
    });
    const open = [
      tab('first', userId, 'room'),
      tab('second', userId, 'room'),
      tab('elsewhere', userId, 'other'),
      tab('somebody', randomUUIDv7(), 'room')
    ];
    Object.assign(sockets, { io: { sockets: { sockets: new Map(open.map((socket, id) => [id, socket])) } } });

    const permissions = { canBlock: true, canDelete: true, canRestore: true, streamId: randomUUIDv7() };
    sockets.emitToUser(userId, 'room', 'chat.permissions.changed', permissions);

    expect(reached).toEqual(['first', 'second']);
  });
});

describe('SocketServer.on', () => {
  test('reports how each command ended, also when the client does not want an answer', async () => {
    const handled: string[] = [];
    const sockets = new SocketServer(
      { incoming: authIncomingEvents, outgoing: chatOutgoingEvents },
      async () => true,
      (event, code) => handled.push(`${event} ${code}`)
    );
    const answers = [{ exp: 1 }, { code: 'auth.rate_limited', message: 'Too many session extensions' }];
    const received: unknown[] = [];
    let receive: (data: unknown, ack?: unknown) => void = () => {};
    const socket = {
      on(_event: string, handler: typeof receive) {
        receive = handler;
      }
    };
    sockets.on(socket as unknown as Socket, 'auth:extend', async (_data, ack) => {
      ack?.(answers.shift() ?? {});
    });

    receive({}, (payload: unknown) => received.push(payload));
    await Bun.sleep(0);
    receive({});
    await Bun.sleep(0);

    expect(handled).toEqual(['auth:extend ok', 'auth:extend auth.rate_limited']);
    expect(received).toEqual([{ exp: 1 }]);
  });
});
