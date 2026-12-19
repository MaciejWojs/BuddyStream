import { describe, expect, it } from 'bun:test';

import { RefreshToken } from '@/modules/auth/domain/entities/RefreshToken';
import { RefreshTokenHash } from '@/modules/auth/domain/value-objects/RefreshTokenHash';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

const hash = RefreshTokenHash.create('a'.repeat(32));

describe('LogoutUser', () => {
  it('revokes the session before it announces its end', async () => {
    const { events, logoutUser, tokens } = appTest();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 60_000);
    const token = RefreshToken.issue(new RefreshTokenId(), hash, new UserId(), null, expiresAt, createdAt, null);
    await tokens.save(token);
    const ended: unknown[] = [];
    events.on('auth.session.ended', async ({ sessionId }) => {
      ended.push([sessionId.value, (await tokens.findById(sessionId))?.isActive()]);
    });

    await logoutUser.execute(hash);

    expect(ended).toEqual([[token.id.value, false]]);
  });

  it('announces nothing for an unknown token', async () => {
    const { events, logoutUser } = appTest();
    const ended: unknown[] = [];
    events.on('auth.session.ended', (event) => {
      ended.push(event);
    });

    await expect(logoutUser.execute(hash)).rejects.toEqual(
      expect.objectContaining({ code: 'auth.refresh_token.invalid' })
    );
    expect(ended).toEqual([]);
  });
});
