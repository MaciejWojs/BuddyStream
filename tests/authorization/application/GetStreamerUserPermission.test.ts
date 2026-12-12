import { describe, expect, it } from 'bun:test';

import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole, permission, streamerRole } from './fixtures';

describe('GetStreamerUserPermission', () => {
  it('returns the permission granted through a role at that streamer', async () => {
    const { repositories, assignStreamerRole, getStreamerUserPermission, grantStreamerRolePermission } = appTest();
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

    const granted = await getStreamerUserPermission.execute(user.userId, streamer.userId, chatDelete.code);

    expect(granted?.id.value).toBe(chatDelete.id.value);
  });

  it('returns null when the role belongs to another streamer', async () => {
    const { repositories, assignStreamerRole, getStreamerUserPermission, grantStreamerRolePermission } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const other = account('cara', 'cara@example.com');
    const user = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(other);
    await repositories.userRepository().save(user);
    await repositories.streamerRoleRepository().save(moderator);
    await repositories.permissionRepository().save(chatDelete);
    await grantStreamerRolePermission.execute(moderator.id, chatDelete.id);
    await assignStreamerRole.execute(streamer.userId, user.userId, moderator.id);

    expect(await getStreamerUserPermission.execute(user.userId, other.userId, chatDelete.code)).toBeNull();
  });

  it('returns null when the only grant is a global role', async () => {
    const { repositories, assignGlobalRole, getStreamerUserPermission, grantGlobalRolePermission } = appTest();
    const user = account('ada', 'ada@example.com');
    const streamer = account('bob', 'bob@example.com');
    const admin = globalRole('admin', 'platform_admin');
    const chatDelete = permission('chat.delete');
    await repositories.userRepository().save(user);
    await repositories.userRepository().save(streamer);
    await repositories.globalRoleRepository().save(admin);
    await repositories.permissionRepository().save(chatDelete);
    await grantGlobalRolePermission.execute(admin.id, chatDelete.id);
    await assignGlobalRole.execute(user.userId, admin.id);

    expect(await getStreamerUserPermission.execute(user.userId, streamer.userId, chatDelete.code)).toBeNull();
  });

  it('returns null when the code is not in the catalog', async () => {
    const { getStreamerUserPermission } = appTest();

    expect(
      await getStreamerUserPermission.execute(new UserId(), new UserId(), new PermissionCode('chat.delete'))
    ).toBeNull();
  });
});
