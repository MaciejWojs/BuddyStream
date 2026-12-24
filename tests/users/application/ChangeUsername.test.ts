import { describe, expect, it } from 'bun:test';

import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { appTest } from '../../appTestContext';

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

describe('ChangeUsername', () => {
  it('renames a user when the name is free', async () => {
    const { users, changeUsername } = appTest();
    const account = user('ada', 'ada@example.com');
    await users.save(account);

    const renamed = await changeUsername.execute(account.userId, new Username('ada_new'));

    expect(renamed.username.value).toBe('ada_new');
    expect((await users.findByUsername(new Username('ada_new')))?.userId.value).toBe(account.userId.value);
    expect(await users.findByUsername(new Username('ada'))).toBeNull();
  });

  it('keeps the user when the name does not change', async () => {
    const { users, changeUsername } = appTest();
    const account = user('ada', 'ada@example.com');
    await users.save(account);

    const same = await changeUsername.execute(account.userId, new Username('ada'));

    expect(same.updatedAt).toBeNull();
    expect((await users.findById(account.userId))?.username.value).toBe('ada');
  });

  it('changes only the case of the own name', async () => {
    const { users, changeUsername } = appTest();
    const account = user('ada', 'ada@example.com');
    await users.save(account);

    expect((await changeUsername.execute(account.userId, new Username('Ada'))).username.value).toBe('Ada');
  });

  it.each(['ada', 'ADA'])('rejects %j when another user is called ada', async (name) => {
    const { users, changeUsername } = appTest();
    const ada = user('ada', 'ada@example.com');
    const grace = user('grace', 'grace@example.com');
    await users.save(ada);
    await users.save(grace);

    await expect(changeUsername.execute(grace.userId, new Username(name))).rejects.toEqual(
      expect.objectContaining({ code: 'user.username.taken', message: 'Username already taken' })
    );
    expect((await users.findById(grace.userId))?.username.value).toBe('grace');
  });

  it('rejects a reserved name', async () => {
    const { users, changeUsername } = appTest();
    const account = user('ada', 'ada@example.com');
    await users.save(account);

    await expect(changeUsername.execute(account.userId, new Username('support'))).rejects.toEqual(
      expect.objectContaining({ code: 'user.username.reserved' })
    );
  });

  it('rejects a missing user', async () => {
    const { changeUsername } = appTest();

    await expect(changeUsername.execute(new UserId(), new Username('ada'))).rejects.toEqual(
      expect.objectContaining({ code: 'user.not_found', message: 'User not found' })
    );
  });
});
