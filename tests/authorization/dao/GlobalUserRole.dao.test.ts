import { IGlobalUserRoleDao } from '@/modules/authorization/infrastructure/dao/IGlobalUserRole.dao';

export class GlobalUserRoleDaoTest implements IGlobalUserRoleDao {
  private readonly pairs = new Set<string>();

  async grant(userId: string, globalRoleId: string) {
    const key = this.pairKey(userId, globalRoleId);
    if (this.pairs.has(key)) {
      return false;
    }
    this.pairs.add(key);
    return true;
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
