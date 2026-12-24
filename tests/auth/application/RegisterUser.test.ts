import { describe, expect, it } from 'bun:test';

import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { appTest } from '../../appTestContext';

const email = new Email('ada@example.com');
const password = Password.fromHash('stored-hash');
const username = new Username('ada');

describe('RegisterUser', () => {
  it('assigns the platform user role', async () => {
    const { registerUser, repositories } = appTest();
    await new AuthorizationSeed(repositories).execute();

    const user = await registerUser.execute(email, password, username);
    const role = await repositories.globalRoleRepository().findByName('user');
    if (!role) {
      throw new Error('user role is missing');
    }

    expect(await repositories.globalUserRoleRepository().listRoleIds(user.userId)).toEqual([role.id]);
  });

  it.each([
    ['e-mail', email, new Username('eve'), 'user.already_exists'],
    ['username', new Email('eve@example.com'), username, 'user.username.taken'],
    ['username in another case', new Email('eve@example.com'), new Username('ADA'), 'user.username.taken']
  ])('rejects a taken %s', async (_, nextEmail, nextUsername, code) => {
    const { registerUser, repositories } = appTest();
    await new AuthorizationSeed(repositories).execute();
    await registerUser.execute(email, password, username);

    await expect(registerUser.execute(nextEmail, password, nextUsername)).rejects.toEqual(
      expect.objectContaining({ code })
    );
  });

  it('rejects a reserved username', async () => {
    const { registerUser, users } = appTest();

    await expect(registerUser.execute(email, password, new Username('Adm1n'))).rejects.toEqual(
      expect.objectContaining({ code: 'user.username.reserved' })
    );
    expect(await users.findByEmail(email)).toBeNull();
  });

  it('rejects registration when the platform user role is missing', async () => {
    const { registerUser, users } = appTest();

    await expect(registerUser.execute(email, password, username)).rejects.toEqual(
      expect.objectContaining({ code: 'role.global.not_found', message: 'Global role not found' })
    );
    expect(await users.findByEmail(email)).toBeNull();
  });
});
