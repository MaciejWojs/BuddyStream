import { IStreamerUserRoleDao } from '@/modules/authorization/infrastructure/dao/IStreamerUserRole.dao';

export class StreamerUserRoleDaoTest implements IStreamerUserRoleDao {
  private readonly triples = new Set<string>();

  async find(streamerId: string, userId: string, streamerRoleId: string) {
    return this.triples.has(this.tripleKey(streamerId, userId, streamerRoleId));
  }

  async grant(streamerId: string, userId: string, streamerRoleId: string) {
    if (streamerId === userId) {
      throw new Error('Failed to assign streamer role');
    }

    const key = this.tripleKey(streamerId, userId, streamerRoleId);
    if (this.triples.has(key)) {
      throw new Error('Failed to assign streamer role');
    }
    this.triples.add(key);
  }

  async listRoleIds(streamerId: string, userId: string) {
    const prefix = `${streamerId}:${userId}:`;
    return [...this.triples].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
  }

  async revoke(streamerId: string, userId: string, streamerRoleId: string) {
    const key = this.tripleKey(streamerId, userId, streamerRoleId);
    if (!this.triples.has(key)) {
      return false;
    }
    this.triples.delete(key);
    return true;
  }

  private tripleKey(streamerId: string, userId: string, streamerRoleId: string) {
    return `${streamerId}:${userId}:${streamerRoleId}`;
  }
}
