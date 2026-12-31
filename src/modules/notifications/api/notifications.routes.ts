import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { wireUserSummary } from '@/modules/users/api/wireUserSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { listNotificationsRoute } from './openapi/listNotifications';
import { markNotificationsReadRoute } from './openapi/markNotificationsRead';

export function createNotificationsRouter(useCases: UseCaseFactory) {
  return new OpenAPIHono<ENV>({ defaultHook })
    .openapi(listNotificationsRoute, async (c) => {
      const session = requireSession(c);

      const query = useCases.notifications.listNotifications();
      const notifications = await query.execute(new UserId(session.sub));
      return c.json(
        notifications.map(({ owner, streamId, ...notification }) => ({
          ...notification,
          owner: wireUserSummary(owner),
          startedAt: notification.startedAt.toISOString(),
          streamId: streamId.value
        })),
        200
      );
    })
    .openapi(markNotificationsReadRoute, async (c) => {
      const session = requireSession(c);

      const command = useCases.notifications.markNotificationsRead();
      await command.execute(new UserId(session.sub));
      return c.body(null, 204);
    });
}
