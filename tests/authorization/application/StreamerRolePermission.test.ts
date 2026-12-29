import { describe, expect, it } from 'bun:test';

import { PermissionId } from '@/modules/authorization/domain/value-objects/permissions/PermissionId';
import { StreamerRoleId } from '@/modules/authorization/domain/value-objects/roles/StreamerRoleId';

import { appTest } from '../../appTestContext';
import { permission, streamerRole } from './fixtures';

describe('GrantStreamerRolePermission', () => {
  it('grants a permission and rejects the same pair again', async () => {
    const { repositories, grantStreamerRolePermission } = appTest();
    const role = streamerRole('moderator', 'moderator');
    const granted = permission('chat_delete');
    await repositories.streamerRoleRepository().save(role);
    await repositories.permissionRepository().save(granted);

    await grantStreamerRolePermission.execute(role.id, granted.id);

    await expect(grantStreamerRolePermission.execute(role.id, granted.id)).rejects.toEqual(
      expect.objectContaining({
        code: 'role.permission.already_granted',
        message: 'Permission already granted to role'
      })
    );
  });

  it('rejects a missing streamer role', async () => {
    const { repositories, grantStreamerRolePermission } = appTest();
    const granted = permission('chat_delete');
    await repositories.permissionRepository().save(granted);

    await expect(grantStreamerRolePermission.execute(new StreamerRoleId(), granted.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.streamer.not_found', message: 'Streamer role not found' })
    );
  });

  it('rejects a missing permission', async () => {
    const { repositories, grantStreamerRolePermission } = appTest();
    const role = streamerRole('moderator', 'moderator');
    await repositories.streamerRoleRepository().save(role);

    await expect(grantStreamerRolePermission.execute(role.id, new PermissionId())).rejects.toEqual(
      expect.objectContaining({ code: 'permission.not_found', message: 'Permission not found' })
    );
  });
});

describe('RevokeStreamerRolePermission', () => {
  it('removes the grant so it can be given again', async () => {
    const { repositories, grantStreamerRolePermission, revokeStreamerRolePermission } = appTest();
    const role = streamerRole('moderator', 'moderator');
    const granted = permission('chat_delete');
    await repositories.streamerRoleRepository().save(role);
    await repositories.permissionRepository().save(granted);
    await grantStreamerRolePermission.execute(role.id, granted.id);

    const grants = repositories.streamerRolePermissionRepository();
    await revokeStreamerRolePermission.execute(role.id, granted.id);
    expect(await grants.find(role.id, granted.id)).toBe(false);
    await grantStreamerRolePermission.execute(role.id, granted.id);
    expect(await grants.find(role.id, granted.id)).toBe(true);
  });

  it('rejects revocation when the permission was not granted', async () => {
    const { repositories, revokeStreamerRolePermission } = appTest();
    const role = streamerRole('moderator', 'moderator');
    const granted = permission('chat_delete');
    await repositories.streamerRoleRepository().save(role);
    await repositories.permissionRepository().save(granted);

    await expect(revokeStreamerRolePermission.execute(role.id, granted.id)).rejects.toEqual(
      expect.objectContaining({
        code: 'role.permission.not_granted',
        message: 'Permission is not granted to role'
      })
    );
  });

  it('rejects revocation of a missing streamer role', async () => {
    const { repositories, revokeStreamerRolePermission } = appTest();
    const granted = permission('chat_delete');
    await repositories.permissionRepository().save(granted);

    await expect(revokeStreamerRolePermission.execute(new StreamerRoleId(), granted.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.streamer.not_found', message: 'Streamer role not found' })
    );
  });
});
