import { sign } from 'hono/jwt';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { Time } from '@/shared/time/Time';

import { AuthError } from '../../domain/errors/AuthErrors';
import { IRefreshTokenRepository } from '../../domain/repositories/IRefreshToken.repository';
import { RefreshTokenHash } from '../../domain/value-objects/RefreshTokenHash';

export class RegenerateAccessToken {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(refreshTokenHash: RefreshTokenHash): Promise<{ accessToken: string; accessExpiresAt: Date }> {
    const refreshToken = await this.refreshTokenRepository.findByHash(refreshTokenHash);
    const user = refreshToken && (await this.userRepository.findById(refreshToken.userId));
    // Before the token, which the block has revoked, so that the user learns why they were signed out.
    if (user?.isBlocked) {
      throw new AuthError('auth.account.blocked');
    }
    if (!user || !refreshToken.isActive()) {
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
