import { verify } from 'hono/jwt';
import {
  JwtAlgorithmMismatch,
  JwtHeaderInvalid,
  JwtTokenExpired,
  JwtTokenInvalid,
  JwtTokenIssuedAt,
  JwtTokenNotBefore,
  JwtTokenSignatureMismatched
} from 'hono/utils/jwt/types';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IdError } from '@/shared/domain/errors/IdError';
import { type IoMiddlewareParams } from '@/shared/types/ws';

import { accessTokenClaimsSchema } from '../accessTokenClaims';
import { readCookie } from '../readCookie';
import { BaseMiddleware } from './BaseMiddleware';

const isRejectedAccessToken = (error: unknown): boolean =>
  error instanceof JwtTokenInvalid ||
  error instanceof JwtHeaderInvalid ||
  error instanceof JwtAlgorithmMismatch ||
  error instanceof JwtTokenNotBefore ||
  error instanceof JwtTokenExpired ||
  error instanceof JwtTokenIssuedAt ||
  error instanceof JwtTokenSignatureMismatched;

export class AccessTokenMiddleware extends BaseMiddleware<IoMiddlewareParams> {
  constructor(private readonly sessionActive: (sessionId: string) => Promise<boolean>) {
    super();
  }

  private async authorize(...args: IoMiddlewareParams): Promise<void> {
    const [socket, next] = args;
    try {
      const accessToken = readCookie(socket.handshake.headers.cookie, APP_CONFIG.http.accessTokenCookie.name);
      if (!accessToken) {
        next(new Error('Unauthorized'));
        return;
      }
      const payload = await verify(
        accessToken,
        EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET'),
        APP_CONFIG.security.jwt_algorithm
      );
      const claims = accessTokenClaimsSchema.safeParse(payload);
      if (!claims.success) {
        next(new Error('Unauthorized'));
        return;
      }
      const userId = new UserId(claims.data.sub).value;
      const sessionId = new RefreshTokenId(claims.data.sid).value;
      if (!(await this.sessionActive(sessionId))) {
        next(new Error('Unauthorized'));
        return;
      }
      socket.data.userId = userId;
      socket.data.sessionId = sessionId;
      socket.data.accessExpiresAt = claims.data.exp;
      next();
    } catch (error) {
      if (isRejectedAccessToken(error) || error instanceof IdError || error instanceof URIError) {
        next(new Error('Unauthorized'));
        return;
      }
      next(error instanceof Error ? error : new Error('Internal Server Error'));
    }
  }

  override use(...args: IoMiddlewareParams): void {
    void this.authorize(...args);
  }
}
