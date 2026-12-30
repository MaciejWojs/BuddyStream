import { describe, expect, it } from 'bun:test';

import { randomUUIDv7 } from 'bun';

import { RefreshTokenDao } from '@/modules/auth/infrastructure/dao/RefreshToken.dao';

import { saveUser } from './fixtures';
import { rolledBack } from './postgres';

const HOUR_MS = 60 * 60_000;

function session(userId: string, expiresAt = new Date(Date.now() + HOUR_MS), revokedAt: Date | null = null) {
  const id = randomUUIDv7();
  return { expires_at: expiresAt, id, revoked_at: revokedAt, token_hash: `hash of ${id}`, user_id: userId };
}

describe('RefreshTokenDao', () => {
  it(
    'keeps the given id, which the access token carries',
    rolledBack(async (db) => {
      const tokens = new RefreshTokenDao(db);
      const user = await saveUser(db, 'ada');
      const { id, ...rest } = session(user.id);

      await tokens.create({ id, ...rest });

      expect(await tokens.findById(id)).toMatchObject(rest);
    })
  );

  it(
    'revokes only the active sessions of the user',
    rolledBack(async (db) => {
      const tokens = new RefreshTokenDao(db);
      const [ada, bob] = [await saveUser(db, 'ada'), await saveUser(db, 'bob')];
      const revokedAt = new Date('2026-12-01');
      const active = [session(ada.id), session(ada.id)];
      const expired = session(ada.id, new Date(Date.now() - HOUR_MS));
      const revoked = session(ada.id, undefined, revokedAt);
      const other = session(bob.id);
      for (const token of [...active, expired, revoked, other]) {
        await tokens.create(token);
      }

      const ids = await tokens.revokeAll(ada.id);

      expect(ids.sort()).toEqual(active.map(({ id }) => id).sort());
      expect(await tokens.revokeAll(ada.id)).toEqual([]);
      expect((await tokens.findById(revoked.id))?.revoked_at).toEqual(revokedAt);
      expect((await tokens.findById(other.id))?.revoked_at).toBeNull();
    })
  );
});
