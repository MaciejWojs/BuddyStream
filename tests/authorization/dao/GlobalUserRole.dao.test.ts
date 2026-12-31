import { IGlobalUserRoleDao } from '@/modules/authorization/infrastructure/dao/IGlobalUserRole.dao';

import { GlobalRolePermissionDaoTest } from './GlobalRolePermission.dao.test';
import { PermissionDaoTest } from './Permission.dao.test';

export class GlobalUserRoleDaoTest implements IGlobalUserRoleDao {
  private readonly pairs = new Set<string>();

  constructor(
    private readonly rolePermissions: GlobalRolePermissionDaoTest,
    private readonly permissions: PermissionDaoTest
  ) {}

  async grant(userId: string, globalRoleId: string) {
    const key = this.pairKey(userId, globalRoleId);
    if (this.pairs.has(key)) {
      return false;
    }
    this.pairs.add(key);
    return true;
  }

  async listPermissionCodes(userId: string) {
    const roleIds = await this.listRoleIds(userId);
    const ids = new Set(roleIds.flatMap((id) => this.rolePermissions.listPermissionIds(id)));
    const permissions = await Promise.all([...ids].map((id) => this.permissions.findById(id)));
    return permissions.flatMap((permission) => permission?.code ?? []).sort();
  }

  async listRoleIds(userId: string) {
    const prefix = `${userId}:`;
    return [...this.pairs].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
  }

  private pairKey(userId: string, globalRoleId: string) {
    return `${userId}:${globalRoleId}`;
  }

  async revoke(userId: string, globalRoleId: string) {
    const key = this.pairKey(userId, globalRoleId);
    if (!this.pairs.has(key)) {
      return false;
    }
    this.pairs.delete(key);
    return true;
  }
}
