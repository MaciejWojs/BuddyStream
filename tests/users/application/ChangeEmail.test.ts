import { describe, expect, it } from 'bun:test';

import { ChangeEmail } from '@/modules/users/application/ChangeEmail';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Passord';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { UserDaoTest } from '@/modules/users/infrastructure/dao/User.dao.test';
import { UserRepository } from '@/modules/users/infrastructure/repository/User.repository';

function setup() {
  const users = new UserRepository(new UserDaoTest());
  return { users, changeEmail: new ChangeEmail(users) };
}

function user(username: string, email: string) {
  return new User(
    new UserId(),
    new Username(username),
    new Email(email),
    Password.fromHash('stored-hash'),
    null,
    null,
    new Date('2026-01-01T00:00:00.000Z'),
    null
  );
}

describe('ChangeEmail', () => {
  it('changes the address when it is free', async () => {
    const { users, changeEmail } = setup();
    const account = user('ada', 'ada@example.com');
    await users.save(account);

    const updated = await changeEmail.execute(account.userId, new Email('ada.next@example.com'));

    expect(updated.email.value).toBe('ada.next@example.com');
    expect((await users.findByEmail(new Email('ada.next@example.com')))?.userId.value).toBe(account.userId.value);
    expect(await users.findByEmail(new Email('ada@example.com'))).toBeNull();
  });

  it('keeps the user when the address does not change', async () => {
    const { users, changeEmail } = setup();
    const account = user('ada', 'ada@example.com');
    await users.save(account);

    const same = await changeEmail.execute(account.userId, new Email('  Ada@Example.com  '));

    expect(same.updatedAt).toBeNull();
    expect((await users.findById(account.userId))?.email.value).toBe('ada@example.com');
  });

  it('rejects an address that another user already has', async () => {
    const { users, changeEmail } = setup();
    const ada = user('ada', 'ada@example.com');
    const grace = user('grace', 'grace@example.com');
    await users.save(ada);
    await users.save(grace);

    await expect(changeEmail.execute(grace.userId, new Email('ada@example.com'))).rejects.toEqual(
      expect.objectContaining({ code: 'user.email.taken', message: 'Email already taken' })
    );
    expect((await users.findById(grace.userId))?.email.value).toBe('grace@example.com');
  });

  it('rejects a missing user', async () => {
    const { changeEmail } = setup();

    await expect(changeEmail.execute(new UserId(), new Email('ada@example.com'))).rejects.toEqual(
      expect.objectContaining({ code: 'user.not_found', message: 'User not found' })
    );
  });
});
