import { OpenAPIHono } from '@hono/zod-openapi';

import { pushEvents } from '@/infrastructure/sse/pushEvents';
import { userEvents } from '@/infrastructure/sse/UserEvents';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { eventsRoute } from './openapi/events';

export function createEventsRouter() {
  return new OpenAPIHono<ENV>({ defaultHook }).openapi(eventsRoute, (c) => {
    const session = requireSession(c);

    return pushEvents(c, userEvents, { expiresAt: session.exp * 1000, owner: session.sid, userId: session.sub });
  });
}
