import { OpenAPIHono } from '@hono/zod-openapi';
import { streamSSE } from 'hono/streaming';

import { userEvents } from '@/infrastructure/sse/UserEvents';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { eventsRoute } from './openapi/events';

// Below the 30 s after which Bun closes an idle connection, and the 60 s of a load balancer.
const HEARTBEAT_MS = 15_000;

export function createEventsRouter() {
  return new OpenAPIHono<ENV>({ defaultHook }).openapi(eventsRoute, (c) => {
    const session = requireSession(c);

    const expiresAt = session.exp * 1000;
    return streamSSE(c, async (stream) => {
      const unsubscribe = userEvents.subscribe(session.sub, ({ data, id, type }) => {
        void stream.writeSSE({ data: JSON.stringify(data), event: type, id });
      });
      const forget = userEvents.onClose(session.sid, () => {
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
  });
}
