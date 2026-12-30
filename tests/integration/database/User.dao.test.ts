import { describe, expect, it } from 'bun:test';

import { UserDao } from '@/modules/users/infrastructure/dao/User.dao';

import { saveUser } from './fixtures';
import { rolledBack } from './postgres';

describe('UserDao', () => {
  it(
    'finds a name in any case and keeps the case it was written in',
    rolledBack(async (db) => {
      await saveUser(db, 'Ada');

      const found = await new UserDao(db).findByUsername('aDA');

      expect(found?.username).toBe('Ada');
    })
  );

  it(
    'does not create a second account with the same name or email',
    rolledBack(async (db) => {
      const users = new UserDao(db);
      await saveUser(db, 'Ada', { email: 'ada@example.com' });

      const sameName = await users.create({ email: 'other@example.com', password_hash: 'hash', username: 'ada' });
      const sameEmail = await users.create({ email: 'ada@example.com', password_hash: 'hash', username: 'bob' });

      expect(sameName).toBeNull();
      expect(sameEmail).toBeNull();
    })
  );

  it(
    'names what is taken when a change collides with another account',
    rolledBack(async (db) => {
      const users = new UserDao(db);
      await saveUser(db, 'Ada');
      const bob = await saveUser(db, 'bob');

      const rename = users.change(bob.id, (user) => ({ ...user, username: 'ADA' }));
      await expect(rename).rejects.toMatchObject({ code: 'user.username.taken' });
      const readdress = users.change(bob.id, (user) => ({ ...user, email: 'Ada@example.com' }));
      await expect(readdress).rejects.toMatchObject({ code: 'user.email.taken' });

      expect(await users.findById(bob.id)).toEqual(bob);
    })
  );

  it(
    'lists the blocked accounts, the last one first',
    rolledBack(async (db) => {
      await saveUser(db, 'free');
      await saveUser(db, 'first', { blocked_at: new Date('2026-12-01') });
      await saveUser(db, 'last', { blocked_at: new Date('2026-12-02') });

      const blocked = await new UserDao(db).findBlocked();

      expect(blocked.map(({ username }) => username)).toEqual(['last', 'first']);
    })
  );
});
