import { OpenAPIHono } from '@hono/zod-openapi';
import { deleteCookie, setCookie } from 'hono/cookie';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { disconnectSignedInSession } from '@/infrastructure/ws/currentSocketServer';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Passord';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { asClientDomainError } from '@/shared/api/errors/mapDomainError';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { RefreshTokenHash } from '../domain/value-objects/RefreshTokenHash';
import { loginRoute } from './openapi/login';
import { logoutRoute } from './openapi/logout';
import { meRoute } from './openapi/me';
import { refreshRoute } from './openapi/refresh';
import { registerRoute } from './openapi/register';

const accessTokenCookieName = APP_CONFIG.http.accessTokenCookie.name;
const refreshTokenCookieName = APP_CONFIG.http.refreshTokenCookie.name;

export function createAuthRouter(useCases: UseCaseFactory) {
  const authRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(meRoute, async (c) => {
      const jwtPayload = c.get('jwt-payload');
      if (!jwtPayload) {
        return c.json({ message: 'Unauthorized' as const }, 401);
      }
      try {
        const userId = new UserId(jwtPayload.sub);
        const command = useCases.users.getUserInformation();
        const user = await command.execute(userId);

        return c.json(
          {
            id: user.userId.value,
            username: user.username.value,
            email: user.email.value,
            avatar_key: user.avatarKey,
            avatar_placeholder: user.avatarPlaceholder,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
          },
          200
        );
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
    })
    .openapi(registerRoute, async (c) => {
      const { username, email, password } = c.req.valid('json');
      try {
        const passwordHash = await Password.create(password);
        const command = useCases.auth.registerUser();
        await command.execute(new Email(email), passwordHash, new Username(username));
        return c.json(
          {
            message: 'User registered successfully'
          },
          200
        );
      } catch (error) {
        const domainError = asClientDomainError(error);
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
    .openapi(loginRoute, async (c) => {
      const { email, password } = c.req.valid('json');
      try {
        const command = useCases.auth.loginUser();
        const { accessToken, refreshToken, refreshExpiresAt, accessExpiresAt } = await command.execute(
          new Email(email),
          password
        );
        setCookie(c, refreshTokenCookieName, refreshToken, {
          httpOnly: true,
          secure: true,
          sameSite: 'Lax',
          expires: refreshExpiresAt,
          path: '/'
        });
        setCookie(c, accessTokenCookieName, accessToken, {
          httpOnly: true,
          secure: true,
          sameSite: 'Lax',
          expires: accessExpiresAt,
          path: '/'
        });
        return c.json(
          {
            message: 'User logged in successfully'
          },
          200
        );
      } catch (error) {
        const domainError = asClientDomainError(error);
        if (domainError?.status === 401) {
          return c.json(domainError.body, 401);
        }
        if (domainError?.status === 422) {
          return c.json(domainError.body, 422);
        }
        console.error(error);
        return c.json({ message: 'Internal Server Error' as const }, 500);
      }
    })
    .openapi(refreshRoute, async (c) => {
      const { refreshToken } = c.req.valid('cookie');
      try {
        const command = useCases.auth.regenerateAccessToken();
        const { accessToken, accessExpiresAt } = await command.execute(RefreshTokenHash.create(refreshToken));
        setCookie(c, accessTokenCookieName, accessToken, {
          httpOnly: true,
          secure: true,
          sameSite: 'Lax',
          expires: accessExpiresAt,
          path: '/'
        });
        return c.json(
          {
            message: 'Access token refreshed successfully',
            accessToken
          },
          200
        );
      } catch (error) {
        const domainError = asClientDomainError(error);
        if (domainError?.status === 401) {
          return c.json(domainError.body, 401);
        }
        if (domainError?.status === 422) {
          return c.json(domainError.body, 422);
        }
        console.error(error);
        return c.json({ message: 'Internal Server Error' as const }, 500);
      }
    })
    .openapi(logoutRoute, async (c) => {
      const { refreshToken } = c.req.valid('cookie');
      deleteCookie(c, refreshTokenCookieName, {
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
        path: '/'
      });
      deleteCookie(c, accessTokenCookieName, {
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
        path: '/'
      });
      try {
        const refreshTokenHash = RefreshTokenHash.create(refreshToken);
        const command = useCases.auth.logoutUser();
        const sessionId = await command.execute(refreshTokenHash);
        disconnectSignedInSession(sessionId.value);
        return c.json({ message: 'User logged out successfully' as const }, 200);
      } catch (error) {
        const domainError = asClientDomainError(error);
        if (domainError?.status === 401) {
          return c.json(domainError.body, 401);
        }
        if (domainError?.status === 422) {
          return c.json(domainError.body, 422);
        }
        console.error(error);
        return c.json({ message: 'Internal Server Error' as const }, 500);
      }
    });

  return authRouter;
}
