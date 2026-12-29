import { describe, expect, it } from 'bun:test';

import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';

import { appTest } from '../../appTestContext';

function present<T>(value: T | null, label: string): T {
  if (!value) {
    throw new Error(`${label} is missing`);
  }
  return value;
}

describe('AuthorizationSeed', () => {
  it('grants the catalog to the seeded roles and ignores a second run', async () => {
    const { repositories } = appTest();
    const seed = new AuthorizationSeed(repositories);

    await seed.execute();
    await seed.execute();

    const user = present(await repositories.globalRoleRepository().findByName('user'), 'user');
    const admin = present(await repositories.globalRoleRepository().findByName('admin'), 'admin');
    const moderator = present(await repositories.streamerRoleRepository().findByName('moderator'), 'moderator');
    const broadcastStart = present(
      await repositories.permissionRepository().findByCode(new PermissionCode('broadcast.start')),
      'broadcast.start'
    );
    const chatBlock = present(
      await repositories.permissionRepository().findByCode(new PermissionCode('chat.block')),
      'chat.block'
    );
    const chatDelete = present(
      await repositories.permissionRepository().findByCode(new PermissionCode('chat.delete')),
      'chat.delete'
    );
    const chatRestore = present(
      await repositories.permissionRepository().findByCode(new PermissionCode('chat.restore')),
      'chat.restore'
    );
    const streamEnd = present(
      await repositories.permissionRepository().findByCode(new PermissionCode('stream.end')),
      'stream.end'
    );
    const userManage = present(
      await repositories.permissionRepository().findByCode(new PermissionCode('user.manage')),
      'user.manage'
    );

    expect(await repositories.globalRolePermissionRepository().find(user.id, broadcastStart.id)).toBe(true);
    expect(await repositories.globalRolePermissionRepository().find(user.id, chatDelete.id)).toBe(false);
    expect(await repositories.globalRolePermissionRepository().find(admin.id, chatBlock.id)).toBe(true);
    expect(await repositories.globalRolePermissionRepository().find(admin.id, chatDelete.id)).toBe(true);
    expect(await repositories.globalRolePermissionRepository().find(admin.id, chatRestore.id)).toBe(true);
    expect(await repositories.globalRolePermissionRepository().find(admin.id, userManage.id)).toBe(true);
    expect(await repositories.globalRolePermissionRepository().find(admin.id, streamEnd.id)).toBe(true);
    expect(await repositories.globalRolePermissionRepository().find(user.id, streamEnd.id)).toBe(false);
    expect(await repositories.globalRolePermissionRepository().find(admin.id, broadcastStart.id)).toBe(false);
    expect(await repositories.streamerRolePermissionRepository().find(moderator.id, chatBlock.id)).toBe(true);
    expect(await repositories.streamerRolePermissionRepository().find(moderator.id, chatDelete.id)).toBe(true);
    expect(await repositories.streamerRolePermissionRepository().find(moderator.id, chatRestore.id)).toBe(true);
    expect(await repositories.streamerRolePermissionRepository().find(moderator.id, userManage.id)).toBe(false);
  });
});
