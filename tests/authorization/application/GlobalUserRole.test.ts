import { describe, expect, it } from 'bun:test';

import { GlobalRoleId } from '@/modules/authorization/domain/value-objects/roles/GlobalRoleId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole } from './fixtures';

describe('AssignGlobalRole', () => {
  it('assigns two different global roles and rejects the same pair again', async () => {
    const { repositories, assignGlobalRole } = appTest();
    const user = account('ada', 'ada@example.com');
    const member = globalRole('user', 'platform_user');
    const admin = globalRole('admin', 'platform_admin');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(member);
    await repositories.globalRoleRepository().save(admin);

    await assignGlobalRole.execute(user.userId, member.id);
    await assignGlobalRole.execute(user.userId, admin.id);

    await expect(assignGlobalRole.execute(user.userId, member.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.already_exists', message: 'Role already assigned' })
    );
  });

  it('rejects a missing user', async () => {
    const { repositories, assignGlobalRole } = appTest();
    const member = globalRole('user', 'platform_user');
    await repositories.globalRoleRepository().save(member);

    await expect(assignGlobalRole.execute(new UserId(), member.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.user_not_found', message: 'User not found' })
    );
  });

  it('rejects a missing global role', async () => {
    const { repositories, assignGlobalRole } = appTest();
    const user = account('ada', 'ada@example.com');
    await repositories.userRepository().save(user);

    await expect(assignGlobalRole.execute(user.userId, new GlobalRoleId())).rejects.toEqual(
      expect.objectContaining({ code: 'role.global.not_found', message: 'Global role not found' })
    );
  });
});

describe('RevokeGlobalRole', () => {
  it('removes the assignment so it can be given again', async () => {
    const { repositories, assignGlobalRole, revokeGlobalRole } = appTest();
    const user = account('ada', 'ada@example.com');
    const member = globalRole('user', 'platform_user');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(member);
    await assignGlobalRole.execute(user.userId, member.id);

    await revokeGlobalRole.execute(user.userId, member.id);
    expect(await repositories.globalUserRoleRepository().listRoleIds(user.userId)).toEqual([]);
    await assignGlobalRole.execute(user.userId, member.id);
    expect(await repositories.globalUserRoleRepository().listRoleIds(user.userId)).toEqual([member.id]);
  });

  it('rejects revocation when the role was not assigned', async () => {
    const { repositories, revokeGlobalRole } = appTest();
    const user = account('ada', 'ada@example.com');
    const member = globalRole('user', 'platform_user');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(member);

    await expect(revokeGlobalRole.execute(user.userId, member.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.not_found', message: 'Role assignment not found' })
    );
  });

  it('rejects revocation for a missing user', async () => {
    const { repositories, revokeGlobalRole } = appTest();
    const member = globalRole('user', 'platform_user');
    await repositories.globalRoleRepository().save(member);

    await expect(revokeGlobalRole.execute(new UserId(), member.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.user_not_found', message: 'User not found' })
    );
  });
});
