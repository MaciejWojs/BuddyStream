import { describe, expect, it } from 'bun:test';

import { verify } from 'hono/jwt';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { RegenerateAccessToken } from '@/modules/auth/application/use-cases/RegenerateAccessToken';
import { RefreshToken } from '@/modules/auth/domain/entities/RefreshToken';
import { RefreshTokenHash } from '@/modules/auth/domain/value-objects/RefreshTokenHash';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { RefreshTokenDaoTest } from '@/modules/auth/infrastructure/dao/RefreshToken.dao.test';
import { RefreshTokenRepository } from '@/modules/auth/infrastructure/repository/RefreshToken.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

const secret = 'a'.repeat(32);

function setup() {
  const tokens = new RefreshTokenRepository(new RefreshTokenDaoTest());
  return { tokens, regenerate: new RegenerateAccessToken(tokens) };
}

function activeToken(userId: UserId) {
  const createdAt = new Date();
  return RefreshToken.issue(
    new RefreshTokenId(),
    RefreshTokenHash.create(secret),
    userId,
    null,
    new Date(createdAt.getTime() + 60_000),
    createdAt,
    null
  );
}

describe('RegenerateAccessToken', () => {
  it('issues an access token for an active refresh token', async () => {
    const { tokens, regenerate } = setup();
    const userId = new UserId();
    const refreshToken = activeToken(userId);
    await tokens.save(refreshToken);

    const { accessToken, accessExpiresAt } = await regenerate.execute(RefreshTokenHash.create(secret));
    const payload = await verify(
      accessToken,
      EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET'),
      APP_CONFIG.security.jwt_algorithm
    );

    expect(payload.sub).toBe(userId.value);
    expect(payload.sid).toBe(refreshToken.id.value);
    expect(payload.exp).toBe(Math.floor(accessExpiresAt.getTime() / 1000));
    expect(await tokens.findByHash(RefreshTokenHash.create(secret))).not.toBeNull();
  });

  it('rejects a missing refresh token', async () => {
    const { regenerate } = setup();

    await expect(regenerate.execute(RefreshTokenHash.create(secret))).rejects.toEqual(
      expect.objectContaining({ code: 'auth.refresh_token.invalid', message: 'Invalid refresh token' })
    );
  });

  it('rejects a revoked refresh token', async () => {
    const { tokens, regenerate } = setup();
    const createdAt = new Date();
    await tokens.save(
      RefreshToken.issue(
        new RefreshTokenId(),
        RefreshTokenHash.create(secret),
        new UserId(),
        createdAt,
        new Date(createdAt.getTime() + 60_000),
        createdAt,
        createdAt
      )
    );

    await expect(regenerate.execute(RefreshTokenHash.create(secret))).rejects.toEqual(
      expect.objectContaining({ code: 'auth.refresh_token.invalid', message: 'Invalid refresh token' })
    );
  });

  it('rejects an expired refresh token', async () => {
    const { tokens, regenerate } = setup();
    const createdAt = new Date(Date.now() - 120_000);
    await tokens.save(
      RefreshToken.reconstitute(
        new RefreshTokenId(),
        RefreshTokenHash.create(secret),
        new UserId(),
        null,
        new Date(createdAt.getTime() + 60_000),
        createdAt,
        null
      )
    );

    await expect(regenerate.execute(RefreshTokenHash.create(secret))).rejects.toEqual(
      expect.objectContaining({ code: 'auth.refresh_token.invalid', message: 'Invalid refresh token' })
    );
  });
});
