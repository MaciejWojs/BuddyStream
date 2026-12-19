import { IGlobalUserRoleDao } from '@/modules/authorization/infrastructure/dao/IGlobalUserRole.dao';

export class GlobalUserRoleDaoTest implements IGlobalUserRoleDao {
  private readonly pairs = new Set<string>();

  async find(userId: string, globalRoleId: string) {
    return this.pairs.has(this.pairKey(userId, globalRoleId));
  }

  async grant(userId: string, globalRoleId: string) {
    const key = this.pairKey(userId, globalRoleId);
    if (this.pairs.has(key)) {
      throw new Error('Failed to assign global role');
    }
    this.pairs.add(key);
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
