import { IStreamerUserRoleDao } from '@/modules/authorization/infrastructure/dao/IStreamerUserRole.dao';

import { UserDaoTest } from '../../users/dao/User.dao.test';

export class StreamerUserRoleDaoTest implements IStreamerUserRoleDao {
  private readonly triples = new Set<string>();

  constructor(private readonly users: UserDaoTest) {}

  async grant(streamerId: string, userId: string, streamerRoleId: string) {
    if (streamerId === userId) {
      throw new Error('Failed to assign streamer role');
    }

    const key = this.tripleKey(streamerId, userId, streamerRoleId);
    if (this.triples.has(key)) {
      return false;
    }
    this.triples.add(key);
    return true;
  }

  async listRoleIds(streamerId: string, userId: string) {
    const prefix = `${streamerId}:${userId}:`;
    return [...this.triples].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
  }

  async listUsers(streamerId: string, streamerRoleId: string) {
    return this.users.rows
      .filter((user) => this.triples.has(this.tripleKey(streamerId, user.id, streamerRoleId)))
      .sort((left, right) => left.username.localeCompare(right.username));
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
