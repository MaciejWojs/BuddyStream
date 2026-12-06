import { OpenAPIHono } from '@hono/zod-openapi';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { db } from '@/infrastructure/db/client';
import { MePayload } from '@/modules/auth/api/schemas/auth.responses.schema';
import { ChangeAvatar } from '@/modules/users/application/ChangeAvatar';
import { ChangeEmail } from '@/modules/users/application/ChangeEmail';
import { ChangeUsername } from '@/modules/users/application/ChangeUsername';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { UserDao } from '@/modules/users/infrastructure/dao/User.dao';
import { UserRepository } from '@/modules/users/infrastructure/repository/User.repository';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { createMediaStorageS3 } from '@/shared/media/MediaStorageS3';
import { ENV } from '@/shared/types/HonoENV';

import { changeAvatarRoute } from './openapi/changeAvatar';
import { changeEmailRoute } from './openapi/changeEmail';
import { changeUsernameRoute } from './openapi/changeUsername';

const usersRouter = new OpenAPIHono<ENV>();

const env = EnvProvider.getInstance();

const mediaStorage = createMediaStorageS3({
  accessKeyId: env.get('S3_ACCESS_KEY_ID'),
  bucket: env.get('S3_BUCKET'),
  endpoint: env.get('S3_ENDPOINT'),
  region: env.get('S3_REGION'),
  secretAccessKey: env.get('S3_SECRET_ACCESS_KEY'),
  sessionToken: env.get('S3_SESSION_TOKEN')
});

function userRepository() {
  return new UserRepository(new UserDao(db));
}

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

usersRouter.openapi(changeUsernameRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { username } = c.req.valid('json');
  try {
    const command = new ChangeUsername(userRepository());
    const user = await command.execute(new UserId(jwtPayload.sub), new Username(username));
    return c.json(toProfile(user), 200);
  } catch (error) {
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

usersRouter.openapi(changeEmailRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { email } = c.req.valid('json');
  try {
    const command = new ChangeEmail(userRepository());
    const user = await command.execute(new UserId(jwtPayload.sub), new Email(email));
    return c.json(toProfile(user), 200);
  } catch (error) {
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

usersRouter.openapi(changeAvatarRoute, async (c) => {
  const jwtPayload = c.get('jwt-payload');
  if (!jwtPayload) {
    return c.json({ message: 'Unauthorized' as const }, 401);
  }

  const { image } = c.req.valid('form');
  try {
    const command = new ChangeAvatar(userRepository(), mediaStorage);
    const user = await command.execute(new UserId(jwtPayload.sub), {
      bytes: new Uint8Array(await image.arrayBuffer()),
      contentType: image.type
    });
    return c.json(toProfile(user), 200);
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

export default usersRouter;
