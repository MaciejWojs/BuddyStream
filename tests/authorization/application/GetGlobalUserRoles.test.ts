import { describe, expect, it } from 'bun:test';

import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole } from './fixtures';

describe('GetGlobalUserRoles', () => {
  it('returns the global roles assigned to the user', async () => {
    const { repositories, assignGlobalRole, getGlobalUserRoles } = appTest();
    const user = account('ada', 'ada@example.com');
    const member = globalRole('user', 'platform_user');
    const admin = globalRole('admin', 'platform_admin');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(member);
    await repositories.globalRoleRepository().save(admin);
    await assignGlobalRole.execute(user.userId, member.id);
    await assignGlobalRole.execute(user.userId, admin.id);

    const roles = await getGlobalUserRoles.execute(user.userId);

    expect(roles.map((role) => role.id.value).sort()).toEqual([admin.id.value, member.id.value].sort());
  });

  it('returns no roles for a user who has none', async () => {
    const { getGlobalUserRoles } = appTest();

    expect(await getGlobalUserRoles.execute(new UserId())).toEqual([]);
  });

  it('skips an assignment whose role row is gone', async () => {
    const { repositories, assignGlobalRole, getGlobalUserRoles } = appTest();
    const user = account('ada', 'ada@example.com');
    const member = globalRole('user', 'platform_user');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(member);
    await assignGlobalRole.execute(user.userId, member.id);
    await repositories.globalRoleRepository().delete(member.id);

    expect(await getGlobalUserRoles.execute(user.userId)).toEqual([]);
  });
});
