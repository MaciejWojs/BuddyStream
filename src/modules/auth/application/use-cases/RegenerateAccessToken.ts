import { sign } from 'hono/jwt';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { Time } from '@/shared/time/Time';

import { AuthError } from '../../domain/errors/AuthErrors';
import { IRefreshTokenRepository } from '../../domain/repositories/IRefreshToken.repository';
import { RefreshTokenHash } from '../../domain/value-objects/RefreshTokenHash';

export class RegenerateAccessToken {
  constructor(private readonly refreshTokenRepository: IRefreshTokenRepository) {
    this.refreshTokenRepository = refreshTokenRepository;
  }

  async execute(refreshTokenHash: RefreshTokenHash): Promise<{ accessToken: string; accessExpiresAt: Date }> {
    const refreshToken = await this.refreshTokenRepository.findByHash(refreshTokenHash);
    if (!refreshToken?.isActive()) {
      throw new AuthError('auth.refresh_token.invalid');
    }

    const accessExpiresAt = Time.expiresAt({ minutes: APP_CONFIG.security.access_token_expires_in_minutes });
    const accessToken = await sign(
      {
        exp: Time.toEpochSeconds(accessExpiresAt),
        sid: refreshToken.id.value,
        sub: refreshToken.userId.value
      },
      EnvProvider.getInstance(process.env).get('ACCESS_TOKEN_SECRET'),
      APP_CONFIG.security.jwt_algorithm
    );

    return { accessToken, accessExpiresAt };
  }
}
