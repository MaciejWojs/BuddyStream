import { describe, expect, test } from 'bun:test';

import type { Socket } from 'socket.io';
import type { z } from 'zod';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { authIncomingEvents } from '@/modules/auth/api/auth.events';
import { registerAuthSocket } from '@/modules/auth/api/auth.socket';

type ExtendHandler = (data: { accessToken: string }, ack?: (payload: Record<string, unknown>) => void) => Promise<void>;

function openSocket() {
  let closed = 0;
  const socket = {
    data: { accessExpiresAt: Math.floor(Date.now() / 1000) + 30, sessionId: 'session', userId: 'user' },
    disconnect() {
      closed += 1;
    }
  };
  return {
    closed: () => closed,
    socket: socket as unknown as Socket
  };
}

function listen(
  replaceAccessToken: SocketServer<typeof authIncomingEvents, Record<string, z.ZodType>>['replaceAccessToken']
) {
  const handlers = new Map<Socket, ExtendHandler>();
  const sockets = {
    on(socket: Socket, _event: 'auth:extend', next: ExtendHandler) {
      handlers.set(socket, next);
    },
    replaceAccessToken
  };
  return {
    extend: (socket: Socket, ack?: (payload: Record<string, unknown>) => void) => {
      const handler = handlers.get(socket);
      if (!handler) {
        throw new Error('missing auth:extend handler');
      }
      return handler({ accessToken: 'token' }, ack);
    },
    sockets: sockets as unknown as SocketServer<typeof authIncomingEvents, Record<string, z.ZodType>>
  };
}

describe('auth:extend', () => {
  test('allows five extensions per second on one socket and stops the sixth', async () => {
    let checks = 0;
    const first = openSocket();
    const second = openSocket();
    const { extend, sockets } = listen(async () => {
      checks += 1;
      return 'extended';
    });
    registerAuthSocket(first.socket, sockets);
    registerAuthSocket(second.socket, sockets);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const replies: Record<string, unknown>[] = [];
      await extend(first.socket, (payload) => {
        replies.push(payload);
      });
      expect(replies[0]?.exp).toBe(first.socket.data.accessExpiresAt);
    }

    const limited: Record<string, unknown>[] = [];
    await extend(first.socket, (payload) => {
      limited.push(payload);
    });
    expect(limited[0]).toEqual({ code: 'auth.rate_limited', message: 'Too many session extensions' });
    expect(checks).toBe(5);

    const other: Record<string, unknown>[] = [];
    await extend(second.socket, (payload) => {
      other.push(payload);
    });
    expect(other[0]?.exp).toBe(second.socket.data.accessExpiresAt);
    expect(checks).toBe(6);
  });

  test('closes the socket when the replacement session is inactive', async () => {
    const opened = openSocket();
    let checks = 0;
    const { extend, sockets } = listen(async () => {
      checks += 1;
      return 'inactive';
    });
    registerAuthSocket(opened.socket, sockets);
    const replies: Record<string, unknown>[] = [];

    await extend(opened.socket, (payload) => {
      replies.push(payload);
    });

    expect(replies[0]).toEqual({ code: 'auth.access_token.invalid', message: 'Unauthorized' });
    expect(opened.closed()).toBe(1);
    expect(checks).toBe(1);
  });

  test('keeps the socket open when the replacement token is invalid', async () => {
    const opened = openSocket();
    const { extend, sockets } = listen(async () => 'invalid');
    registerAuthSocket(opened.socket, sockets);
    const replies: Record<string, unknown>[] = [];

    await extend(opened.socket, (payload) => {
      replies.push(payload);
    });

    expect(replies[0]).toEqual({ code: 'auth.access_token.invalid', message: 'Unauthorized' });
    expect(opened.closed()).toBe(0);
  });
});
