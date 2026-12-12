import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { MePayload } from '@/modules/auth/api/schemas/auth.responses.schema';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { changeAvatarRoute } from './openapi/changeAvatar';
import { changeEmailRoute } from './openapi/changeEmail';
import { changeUsernameRoute } from './openapi/changeUsername';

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
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }

      const { username } = c.req.valid('json');
      const command = useCases.users.changeUsername();
      const user = await command.execute(new UserId(jwtPayload.sub), new Username(username));
      return c.json(toProfile(user), 200);
    })
    .openapi(changeEmailRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }

      const { email } = c.req.valid('json');
      const command = useCases.users.changeEmail();
      const user = await command.execute(new UserId(jwtPayload.sub), new Email(email));
      return c.json(toProfile(user), 200);
    })
    .openapi(changeAvatarRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }

      const { image } = c.req.valid('form');
      const command = useCases.users.changeAvatar();
      const user = await command.execute(new UserId(jwtPayload.sub), image);
      return c.json(toProfile(user), 200);
    });

  return usersRouter;
}
