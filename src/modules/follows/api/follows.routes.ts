import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { followUserRoute } from './openapi/followUser';
import { unfollowUserRoute } from './openapi/unfollowUser';

export function createFollowsRouter(useCases: UseCaseFactory) {
  const followsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(followUserRoute, async (c) => {
      const session = requireSession(c);

      const { userId } = c.req.valid('param');
      const command = useCases.follows.followUser();
      await command.execute(new UserId(session.sub), new UserId(userId));
      return c.body(null, 204);
    })
    .openapi(unfollowUserRoute, async (c) => {
      const session = requireSession(c);

      const { userId } = c.req.valid('param');
      const command = useCases.follows.unfollowUser();
      await command.execute(new UserId(session.sub), new UserId(userId));
      return c.body(null, 204);
    });

  return followsRouter;
}
