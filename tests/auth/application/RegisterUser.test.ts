import { describe, expect, it } from 'bun:test';

import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Passord';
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

    expect(await repositories.globalUserRoleRepository().find(user.userId, role.id)).toBe(true);
  });

  it('rejects registration when the platform user role is missing', async () => {
    const { registerUser, users } = appTest();

    await expect(registerUser.execute(email, password, username)).rejects.toEqual(
      expect.objectContaining({ code: 'role.global.not_found', message: 'Global role not found' })
    );
    expect(await users.findByEmail(email)).toBeNull();
  });
});
