import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { MePayload } from '@/modules/auth/api/schemas/auth.responses.schema';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { blockUserRoute, listBlockedUsersRoute, unblockUserRoute } from './openapi/blockedUsers';
import { changeAvatarRoute } from './openapi/changeAvatar';
import { changeEmailRoute } from './openapi/changeEmail';
import { changeUsernameRoute } from './openapi/changeUsername';
import { wireUserSummary } from './wireUserSummary';

function toProfile(user: User): MePayload {
  return {
    id: user.userId.value,
    username: user.username.value,
    email: user.email.value,
    avatar_key: user.avatarKey,
    avatar_placeholder: user.avatarPlaceholder,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export function createUsersRouter(useCases: UseCaseFactory) {
  const usersRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(changeUsernameRoute, async (c) => {
      const session = requireSession(c);

      const { username } = c.req.valid('json');
      const command = useCases.users.changeUsername();
      const user = await command.execute(new UserId(session.sub), new Username(username));
      return c.json(toProfile(user), 200);
    })
    .openapi(changeEmailRoute, async (c) => {
      const session = requireSession(c);

      const { email } = c.req.valid('json');
      const command = useCases.users.changeEmail();
      const user = await command.execute(new UserId(session.sub), new Email(email));
      return c.json(toProfile(user), 200);
    })
    .openapi(changeAvatarRoute, async (c) => {
      const session = requireSession(c);

      const { image } = c.req.valid('form');
      const command = useCases.users.changeAvatar();
      const user = await command.execute(new UserId(session.sub), image);
      return c.json(toProfile(user), 200);
    })
    .openapi(listBlockedUsersRoute, async (c) => {
      const session = requireSession(c);

      const query = useCases.users.listBlockedUsers();
      const users = await query.execute(new UserId(session.sub));
      return c.json(
        users.map((user) => wireUserSummary(user.summarize())),
        200
      );
    })
    .openapi(blockUserRoute, async (c) => {
      const session = requireSession(c);

      const { username } = c.req.valid('json');
      const command = useCases.users.blockUser();
      const user = await command.execute(new UserId(session.sub), new Username(username));
      return c.json(wireUserSummary(user.summarize()), 200);
    })
    .openapi(unblockUserRoute, async (c) => {
      const session = requireSession(c);

      const { userId } = c.req.valid('param');
      const command = useCases.users.unblockUser();
      await command.execute(new UserId(session.sub), new UserId(userId));
      return c.body(null, 204);
    });

  return usersRouter;
}
