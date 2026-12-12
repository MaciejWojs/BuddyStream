import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { FollowError } from '@/modules/follows/domain/errors/FollowErrors';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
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
      try {
        const command = useCases.follows.followUser();
        await command.execute(new UserId(jwtPayload.sub), new UserId(userId));
        return c.body(null, 204);
      } catch (error) {
        if (error instanceof FollowError && error.code === 'follow.self') {
          return c.json({ code: error.code, message: error.message }, 422);
        }
        const domainError = asClientDomainError(error);
        if (domainError?.status === 404) {
          return c.json(domainError.body, 404);
        }
        if (domainError?.status === 409) {
          return c.json(domainError.body, 409);
        }
        if (domainError?.status === 422) {
          return c.json(domainError.body, 422);
        }
        console.error(error);
        return c.json({ message: 'Internal Server Error' as const }, 500);
      }
    })
    .openapi(unfollowUserRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }

      const { userId } = c.req.valid('param');
      try {
        const command = useCases.follows.unfollowUser();
        await command.execute(new UserId(jwtPayload.sub), new UserId(userId));
        return c.body(null, 204);
      } catch (error) {
        const domainError = asClientDomainError(error);
        if (domainError?.status === 404) {
          return c.json(domainError.body, 404);
        }
        if (domainError?.status === 422) {
          return c.json(domainError.body, 422);
        }
        console.error(error);
        return c.json({ message: 'Internal Server Error' as const }, 500);
      }
    });

  return followsRouter;
}
