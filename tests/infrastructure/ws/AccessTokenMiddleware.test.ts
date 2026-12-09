import { describe, expect, test } from 'bun:test';

import { sign } from 'hono/jwt';
import type { Socket } from 'socket.io';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { AccessTokenMiddleware } from '@/infrastructure/ws/middleware/AccessTokenMiddleware';
import { type IoMiddlewareParams } from '@/shared/types/ws';

const secret = EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET');
const userId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2910';
const sessionId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911';

async function token(exp: number) {
  return sign({ exp, sid: sessionId, sub: userId }, secret, APP_CONFIG.security.jwt_algorithm);
}

function handshake(cookie?: string) {
  return {
    data: {},
    handshake: { headers: { cookie } }
  } as unknown as Socket;
}

function authorize(socket: Socket, sessionActive: (sessionId: string) => Promise<boolean> = async () => true) {
  return new Promise<Error | undefined>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('next was not called')), 1000);
    const next = (error?: Error) => {
      clearTimeout(timer);
      resolve(error);
    };
    new AccessTokenMiddleware(sessionActive).use(socket, next as IoMiddlewareParams[1]);
  });
}

describe('AccessTokenMiddleware', () => {
  test('rejects a missing cookie', async () => {
    const error = await authorize(handshake());
    expect(error?.message).toBe('Unauthorized');
  });

  test('rejects a malformed cookie', async () => {
    const error = await authorize(handshake('accessToken=%'));
    expect(error?.message).toBe('Unauthorized');
  });

  test('rejects a bad token', async () => {
    const error = await authorize(handshake('accessToken=not-a-jwt'));
    expect(error?.message).toBe('Unauthorized');
  });

  test('rejects an expired token', async () => {
    const accessToken = await token(Math.floor(Date.now() / 1000) - 60);
    const error = await authorize(handshake(`accessToken=${accessToken}`));
    expect(error?.message).toBe('Unauthorized');
  });

  test('rejects a token without a session', async () => {
    const accessToken = await sign(
      { exp: Math.floor(Date.now() / 1000) + 60, sub: userId },
      secret,
      APP_CONFIG.security.jwt_algorithm
    );
    const error = await authorize(handshake(`accessToken=${accessToken}`));
    expect(error?.message).toBe('Unauthorized');
  });

  test('rejects an inactive session', async () => {
    const exp = Math.floor(Date.now() / 1000) + 60;
    const socket = handshake(`accessToken=${await token(exp)}`);
    const error = await authorize(socket, async () => false);
    expect(error?.message).toBe('Unauthorized');
    expect(socket.data.userId).toBeUndefined();
    expect(socket.data.sessionId).toBeUndefined();
  });

  test('stores the user, session and expiry from a valid token', async () => {
    const exp = Math.floor(Date.now() / 1000) + 60;
    const socket = handshake(`accessToken=${await token(exp)}`);
    const error = await authorize(socket);
    expect(error).toBeUndefined();
    expect(socket.data.userId).toBe(userId);
    expect(socket.data.sessionId).toBe(sessionId);
    expect(socket.data.accessExpiresAt).toBe(exp);
  });
});
