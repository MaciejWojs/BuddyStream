import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { User } from '@/modules/users/domain/entities/User';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { addModeratorRoute, listModeratorsRoute, removeModeratorRoute } from './openapi/moderators';

function toSummary(user: User) {
  return {
    avatar_key: user.avatarKey,
    avatar_placeholder: user.avatarPlaceholder,
    id: user.userId.value,
    username: user.username.value
  };
}

export function createModeratorsRouter(useCases: UseCaseFactory) {
  const moderatorsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(listModeratorsRoute, async (c) => {
      const session = requireSession(c);

      const query = useCases.authorization.listModerators();
      const moderators = await query.execute(new UserId(session.sub));
      return c.json(moderators.map(toSummary), 200);
    })
    .openapi(addModeratorRoute, async (c) => {
      const session = requireSession(c);

      const { username } = c.req.valid('json');
      const command = useCases.authorization.addModerator();
      const moderator = await command.execute(new UserId(session.sub), new Username(username));
      return c.json(toSummary(moderator), 201);
    })
    .openapi(removeModeratorRoute, async (c) => {
      const session = requireSession(c);

      const { userId } = c.req.valid('param');
      const command = useCases.authorization.removeModerator();
      await command.execute(new UserId(session.sub), new UserId(userId));
      return c.body(null, 204);
    });

  return moderatorsRouter;
}
