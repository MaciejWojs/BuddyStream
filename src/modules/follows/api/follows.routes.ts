import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { followUserRoute } from './openapi/followUser';
import { unfollowUserRoute } from './openapi/unfollowUser';

export function createFollowsRouter(useCases: UseCaseFactory) {
  const followsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(followUserRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }

      const { userId } = c.req.valid('param');
      const command = useCases.follows.followUser();
      await command.execute(new UserId(jwtPayload.sub), new UserId(userId));
      return c.body(null, 204);
    })
    .openapi(unfollowUserRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }

      const { userId } = c.req.valid('param');
      const command = useCases.follows.unfollowUser();
      await command.execute(new UserId(jwtPayload.sub), new UserId(userId));
      return c.body(null, 204);
    });

  return followsRouter;
}
