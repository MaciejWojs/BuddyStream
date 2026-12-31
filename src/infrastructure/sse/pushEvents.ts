import { type Context } from 'hono';
import { streamSSE } from 'hono/streaming';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type UserEvent } from '@/shared/events/UserEvent';

import { type UserEvents } from './UserEvents';

const HEARTBEAT_MS = APP_CONFIG.http.sse.heartbeat_ms;

/**
 * Answers with the events of a user until `expiresAt`, or until the connection of `owner` is closed. `findFirst` gives
 * what comes before them. It runs once the connection listens, so that nothing is missed in between.
 */
export function pushEvents(
  c: Context,
  events: UserEvents,
  {
    expiresAt,
    findFirst,
    owner,
    userId
  }: { expiresAt: number; findFirst?: () => Promise<UserEvent[]>; owner: string; userId: string }
) {
  return streamSSE(c, async (stream) => {
    const write = ({ data, id, type }: UserEvent) => stream.writeSSE({ data: JSON.stringify(data), event: type, id });
    const unsubscribe = events.subscribe(userId, (event) => {
      void write(event);
    });
    const forget = events.onClose(owner, () => {
      void stream.close();
    });
    stream.onAbort(() => {
      unsubscribe();
      forget();
    });
    try {
      for (const event of (await findFirst?.()) ?? []) {
        await write(event);
      }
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
