import { describe, expect, it } from 'bun:test';

import { randomUUIDv7 } from 'bun';

import { type DatabaseClient } from '@/infrastructure/db/client';
import { RefreshTokenDao } from '@/modules/auth/infrastructure/dao/RefreshToken.dao';

/** Answers an insert like Postgres: a column that is missing from it gets its default. */
const database = {
  insert: () => ({
    values: (row: object) => ({
      returning: async () => [{ id: randomUUIDv7(), ...row }]
    })
  })
} as unknown as DatabaseClient;

describe('RefreshTokenDao', () => {
  it('stores the id of the session, which access tokens carry as sid', async () => {
    const id = randomUUIDv7();

    const stored = await new RefreshTokenDao(database).create({
      id,
      expires_at: new Date(),
      token_hash: 'hash',
      user_id: randomUUIDv7()
    });

    expect(stored.id).toBe(id);
  });
});
