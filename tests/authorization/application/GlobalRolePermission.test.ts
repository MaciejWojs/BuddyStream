import { describe, expect, it } from 'bun:test';

import { PermissionId } from '@/modules/authorization/domain/value-objects/permissions/PermissionId';
import { GlobalRoleId } from '@/modules/authorization/domain/value-objects/roles/GlobalRoleId';

import { appTest } from '../../appTestContext';
import { globalRole, permission } from './fixtures';

describe('GrantGlobalRolePermission', () => {
  it('grants a permission and rejects the same pair again', async () => {
    const { repositories, grantGlobalRolePermission } = appTest();
    const role = globalRole('admin', 'platform_admin');
    const granted = permission('chat_delete');
    await repositories.globalRoleRepository().save(role);
    await repositories.permissionRepository().save(granted);

    await grantGlobalRolePermission.execute(role.id, granted.id);

    await expect(grantGlobalRolePermission.execute(role.id, granted.id)).rejects.toEqual(
      expect.objectContaining({
        code: 'role.permission.already_granted',
        message: 'Permission already granted to role'
      })
    );
  });

  it('rejects a missing global role', async () => {
    const { repositories, grantGlobalRolePermission } = appTest();
    const granted = permission('chat_delete');
    await repositories.permissionRepository().save(granted);

    await expect(grantGlobalRolePermission.execute(new GlobalRoleId(), granted.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.global.not_found', message: 'Global role not found' })
    );
  });

  it('rejects a missing permission', async () => {
    const { repositories, grantGlobalRolePermission } = appTest();
    const role = globalRole('admin', 'platform_admin');
    await repositories.globalRoleRepository().save(role);

    await expect(grantGlobalRolePermission.execute(role.id, new PermissionId())).rejects.toEqual(
      expect.objectContaining({ code: 'permission.not_found', message: 'Permission not found' })
    );
  });
});

describe('RevokeGlobalRolePermission', () => {
  it('removes the grant so it can be given again', async () => {
    const { repositories, grantGlobalRolePermission, revokeGlobalRolePermission } = appTest();
    const role = globalRole('admin', 'platform_admin');
    const granted = permission('chat_delete');
    await repositories.globalRoleRepository().save(role);
    await repositories.permissionRepository().save(granted);
    await grantGlobalRolePermission.execute(role.id, granted.id);

    const grants = repositories.globalRolePermissionRepository();
    await revokeGlobalRolePermission.execute(role.id, granted.id);
    expect(await grants.find(role.id, granted.id)).toBe(false);
    await grantGlobalRolePermission.execute(role.id, granted.id);
    expect(await grants.find(role.id, granted.id)).toBe(true);
  });

  it('rejects revocation when the permission was not granted', async () => {
    const { repositories, revokeGlobalRolePermission } = appTest();
    const role = globalRole('admin', 'platform_admin');
    const granted = permission('chat_delete');
    await repositories.globalRoleRepository().save(role);
    await repositories.permissionRepository().save(granted);

    await expect(revokeGlobalRolePermission.execute(role.id, granted.id)).rejects.toEqual(
      expect.objectContaining({
        code: 'role.permission.not_granted',
        message: 'Permission is not granted to role'
      })
    );
  });

  it('rejects revocation of a missing global role', async () => {
    const { repositories, revokeGlobalRolePermission } = appTest();
    const granted = permission('chat_delete');
    await repositories.permissionRepository().save(granted);

    await expect(revokeGlobalRolePermission.execute(new GlobalRoleId(), granted.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.global.not_found', message: 'Global role not found' })
    );
  });
});
