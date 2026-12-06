import { OpenAPIHono } from '@hono/zod-openapi';

import { db } from '@/infrastructure/db/client';
import { FollowUser } from '@/modules/follows/application/usecases/FollowUser';
import { UnfollowUser } from '@/modules/follows/application/usecases/UnfollowUser';
import { FollowError } from '@/modules/follows/domain/errors/FollowErrors';
import { FollowDao } from '@/modules/follows/infrastructure/dao/Follow.dao';
import { FollowRepository } from '@/modules/follows/infrastructure/repository/Follow.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { UserDao } from '@/modules/users/infrastructure/dao/User.dao';
import { UserRepository } from '@/modules/users/infrastructure/repository/User.repository';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { ENV } from '@/shared/types/HonoENV';

import { followUserRoute } from './openapi/followUser';
import { unfollowUserRoute } from './openapi/unfollowUser';

const followsRouter = new OpenAPIHono<ENV>();

function repositories() {
  return {
    followRepository: new FollowRepository(new FollowDao(db)),
    userRepository: new UserRepository(new UserDao(db))
  };
}

followsRouter.openapi(followUserRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { userId } = c.req.valid('param');
  try {
    const { followRepository, userRepository } = repositories();
    const command = new FollowUser(followRepository, userRepository);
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
});

followsRouter.openapi(unfollowUserRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { userId } = c.req.valid('param');
  try {
    const { followRepository, userRepository } = repositories();
    const command = new UnfollowUser(followRepository, userRepository);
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

export default followsRouter;
