import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { RefreshToken } from '../../domain/entities/RefreshToken';
import { IRefreshTokenRepository } from '../../domain/repositories/IRefreshToken.repository';
import { RefreshTokenHash } from '../../domain/value-objects/RefreshTokenHash';
import { RefreshTokenId } from '../../domain/value-objects/RefreshTokenId';
import { IRefreshTokenDao } from '../dao/IRefreshToken.dao';
import { RefreshTokenMapper } from '../mappers/RefreshToken.mapper';

export class RefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly refreshTokenDao: IRefreshTokenDao) {
    this.refreshTokenDao = refreshTokenDao;
  }

  async delete(refreshToken: RefreshToken) {
    const existingRefreshToken = await this.findByHash(refreshToken.tokenHash);
    if (existingRefreshToken) {
      await this.refreshTokenDao.delete(refreshToken.tokenHash.value);
    }
  }

  async findByHash(hash: RefreshTokenHash) {
    const refreshTokenPersistence = await this.refreshTokenDao.findByToken(hash.value);
    return refreshTokenPersistence ? RefreshTokenMapper.toDomain(refreshTokenPersistence) : null;
  }

  async findById(id: RefreshTokenId) {
    const refreshTokenPersistence = await this.refreshTokenDao.findById(id.value);
    return refreshTokenPersistence ? RefreshTokenMapper.toDomain(refreshTokenPersistence) : null;
  }

  async revokeAll(userId: UserId) {
    const ids = await this.refreshTokenDao.revokeAll(userId.value);
    return ids.map((id) => new RefreshTokenId(id));
  }

  async save(refreshToken: RefreshToken) {
    const existingRefreshToken = await this.findByHash(refreshToken.tokenHash);
    const refreshTokenPersistence = RefreshTokenMapper.toPersistence(refreshToken);
    if (existingRefreshToken) {
      await this.refreshTokenDao.update(refreshTokenPersistence);
    } else {
      await this.refreshTokenDao.create(refreshTokenPersistence);
    }
  }
}
