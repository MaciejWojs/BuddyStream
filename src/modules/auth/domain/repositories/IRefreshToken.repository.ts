import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { RefreshToken } from '../entities/RefreshToken';
import { RefreshTokenHash } from '../value-objects/RefreshTokenHash';
import { RefreshTokenId } from '../value-objects/RefreshTokenId';

export interface IRefreshTokenRepository {
  save(refreshToken: RefreshToken): Promise<void>;
  findByHash(hash: RefreshTokenHash): Promise<RefreshToken | null>;
  findById(id: RefreshTokenId): Promise<RefreshToken | null>;
  /** Returns the sessions that were still active. */
  revokeAll(userId: UserId): Promise<RefreshTokenId[]>;
  delete(refreshToken: RefreshToken): Promise<void>;
}
