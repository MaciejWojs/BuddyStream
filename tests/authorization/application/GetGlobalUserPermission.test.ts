import { describe, expect, it } from 'bun:test';

import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole, permission, streamerRole } from './fixtures';

describe('GetGlobalUserPermission', () => {
  it('returns the permission granted through a global role', async () => {
    const { repositories, assignGlobalRole, getGlobalUserPermission, grantGlobalRolePermission } = appTest();
    const user = account('ada', 'ada@example.com');
    const admin = globalRole('admin', 'platform_admin');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(admin);
    await repositories.permissionRepository().save(chatDelete);
    await grantGlobalRolePermission.execute(admin.id, chatDelete.id);
    await assignGlobalRole.execute(user.userId, admin.id);

    const granted = await getGlobalUserPermission.execute(user.userId, chatDelete.code);

    expect(granted?.id.value).toBe(chatDelete.id.value);
    expect(granted?.code.value).toBe('CHAT.DELETE');
  });

  it('returns null when the assigned role does not have the code', async () => {
    const { repositories, assignGlobalRole, getGlobalUserPermission } = appTest();
    const user = account('ada', 'ada@example.com');
    const member = globalRole('user', 'platform_user');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(user);
    await repositories.globalRoleRepository().save(member);
    await repositories.permissionRepository().save(chatDelete);
    await assignGlobalRole.execute(user.userId, member.id);

    expect(await getGlobalUserPermission.execute(user.userId, chatDelete.code)).toBeNull();
  });

  it('returns null when the only grant is a streamer role', async () => {
    const { repositories, assignStreamerRole, getGlobalUserPermission, grantStreamerRolePermission } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const user = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(user);
    await repositories.streamerRoleRepository().save(moderator);
    await repositories.permissionRepository().save(chatDelete);
    await grantStreamerRolePermission.execute(moderator.id, chatDelete.id);
    await assignStreamerRole.execute(streamer.userId, user.userId, moderator.id);

    expect(await getGlobalUserPermission.execute(user.userId, chatDelete.code)).toBeNull();
  });

  it('returns null when the code is not in the catalog', async () => {
    const { getGlobalUserPermission } = appTest();

    expect(await getGlobalUserPermission.execute(new UserId(), new PermissionCode('chat.delete'))).toBeNull();
  });
});
