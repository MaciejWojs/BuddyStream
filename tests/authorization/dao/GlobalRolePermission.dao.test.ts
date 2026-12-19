import { IGlobalRolePermissionDao } from '@/modules/authorization/infrastructure/dao/IGlobalRolePermission.dao';

export class GlobalRolePermissionDaoTest implements IGlobalRolePermissionDao {
  private readonly pairs = new Set<string>();

  async find(globalRoleId: string, permissionId: string) {
    return this.pairs.has(this.pairKey(globalRoleId, permissionId));
  }

  async grant(globalRoleId: string, permissionId: string) {
    const key = this.pairKey(globalRoleId, permissionId);
    if (this.pairs.has(key)) {
      throw new Error('Failed to grant global role permission');
    }
    this.pairs.add(key);
  }

  private pairKey(globalRoleId: string, permissionId: string) {
    return `${globalRoleId}:${permissionId}`;
  }

  async revoke(globalRoleId: string, permissionId: string) {
    const key = this.pairKey(globalRoleId, permissionId);
    if (!this.pairs.has(key)) {
      return false;
    }
    this.pairs.delete(key);
    return true;
  }
}
