import { type Context } from 'hono';
import { streamSSE } from 'hono/streaming';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

import { type UserEvents } from './UserEvents';

const HEARTBEAT_MS = APP_CONFIG.http.sse.heartbeat_ms;

/** Answers with the events of a user until `expiresAt`, or until the connection of `owner` is closed. */
export function pushEvents(
  c: Context,
  events: UserEvents,
  { expiresAt, owner, userId }: { expiresAt: number; owner: string; userId: string }
) {
  return streamSSE(c, async (stream) => {
    const unsubscribe = events.subscribe(userId, ({ data, id, type }) => {
      void stream.writeSSE({ data: JSON.stringify(data), event: type, id });
    });
    const forget = events.onClose(owner, () => {
      void stream.close();
    });
    stream.onAbort(() => {
      unsubscribe();
      forget();
    });
    try {
      while (!stream.aborted && !stream.closed && Date.now() < expiresAt) {
        await stream.write(': ping\n\n');
        await stream.sleep(Math.min(HEARTBEAT_MS, Math.max(0, expiresAt - Date.now())));
      }
    } finally {
      unsubscribe();
      forget();
    }
  });
}
