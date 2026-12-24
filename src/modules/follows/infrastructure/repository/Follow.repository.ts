import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { Follow } from '../../domain/entities/Follow';
import { FollowError } from '../../domain/errors/FollowErrors';
import { IFollowRepository } from '../../domain/repositories/IFollow.repository';
import { FollowId } from '../../domain/value-objects/FollowId';
import { IFollowDao } from '../dao/IFollow.dao';
import { FollowMapper } from '../mappers/Follow.mapper';

export class FollowRepository implements IFollowRepository {
  constructor(private readonly followDao: IFollowDao) {
    this.followDao = followDao;
  }

  countFollowers(followeeId: UserId) {
    return this.followDao.countFollowers(followeeId.value);
  }

  async delete(follow: Follow) {
    await this.followDao.delete(FollowMapper.toPersistence(follow));
  }

  async findByFollowerIdAndFolloweeId(followerId: UserId, followeeId: UserId) {
    const followPersistence = await this.followDao.findByFollowerIdAndFolloweeId(followerId.value, followeeId.value);
    if (!followPersistence) {
      return null;
    }
    return FollowMapper.toDomain(followPersistence);
  }

  async findById(id: FollowId) {
    const followPersistence = await this.followDao.findById(id.value);
    if (!followPersistence) {
      return null;
    }
    return FollowMapper.toDomain(followPersistence);
  }

  async findFollowerIds(followeeId: UserId) {
    const ids = await this.followDao.findFollowerIds(followeeId.value);
    return ids.map((id) => new UserId(id));
  }

  async save(follow: Follow) {
    const saved = await this.followDao.save(FollowMapper.toPersistence(follow));
    if (!saved) {
      throw new FollowError('follow.already_exists');
    }
  }
}
