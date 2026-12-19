import { IStreamerRolePermissionDao } from '@/modules/authorization/infrastructure/dao/IStreamerRolePermission.dao';

export class StreamerRolePermissionDaoTest implements IStreamerRolePermissionDao {
  private readonly pairs = new Set<string>();

  async find(streamerRoleId: string, permissionId: string) {
    return this.pairs.has(this.pairKey(streamerRoleId, permissionId));
  }

  async grant(streamerRoleId: string, permissionId: string) {
    const key = this.pairKey(streamerRoleId, permissionId);
    if (this.pairs.has(key)) {
      throw new Error('Failed to grant streamer role permission');
    }
    this.pairs.add(key);
  }

  private pairKey(streamerRoleId: string, permissionId: string) {
    return `${streamerRoleId}:${permissionId}`;
  }

  async revoke(streamerRoleId: string, permissionId: string) {
    const key = this.pairKey(streamerRoleId, permissionId);
    if (!this.pairs.has(key)) {
      return false;
    }
    this.pairs.delete(key);
    return true;
  }
}
