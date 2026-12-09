import type { Socket } from 'socket.io';
import type { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type SocketServer } from '@/infrastructure/ws/SocketServer';

import { authIncomingEvents } from './auth.events';

const EXTEND_WINDOW_MS = 1000;
const INVALID_TOKEN = { code: 'auth.access_token.invalid', message: 'Unauthorized' } as const;
const RATE_LIMITED = { code: 'auth.rate_limited', message: 'Too many session extensions' } as const;

const extendAttempts = new WeakMap<Socket, number[]>();

function allowAuthExtend(socket: Socket): boolean {
  const now = Date.now();
  const recent = (extendAttempts.get(socket) ?? []).filter((at) => now - at < EXTEND_WINDOW_MS);
  if (recent.length >= APP_CONFIG.domain.limits.auth.extends_per_second) {
    extendAttempts.set(socket, recent);
    return false;
  }
  recent.push(now);
  extendAttempts.set(socket, recent);
  return true;
}

export function registerAuthSocket<
  Incoming extends typeof authIncomingEvents,
  Outgoing extends Record<string, z.ZodType>
>(socket: Socket, sockets: SocketServer<Incoming, Outgoing>): void {
  sockets.on(socket, 'auth:extend', (data, ack) => {
    return (async () => {
      if (!allowAuthExtend(socket)) {
        ack?.(RATE_LIMITED);
        return;
      }
      const result = await sockets.replaceAccessToken(socket, data.accessToken);
      if (result === 'inactive') {
        ack?.(INVALID_TOKEN);
        socket.disconnect(true);
        return;
      }
      if (result !== 'extended') {
        ack?.(INVALID_TOKEN);
        return;
      }
      ack?.({ exp: socket.data.accessExpiresAt });
    })();
  });
}
