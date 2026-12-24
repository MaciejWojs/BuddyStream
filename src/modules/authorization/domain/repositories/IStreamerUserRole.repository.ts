import { User } from '@/modules/users/domain/entities/User';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamerRoleId } from '../value-objects/roles/StreamerRoleId';

export interface IStreamerUserRoleRepository {
  grant(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<boolean>;
  listRoleIds(streamerId: UserId, userId: UserId): Promise<StreamerRoleId[]>;
  /** Everybody with that role at the streamer, by name. */
  listUsers(streamerId: UserId, streamerRoleId: StreamerRoleId): Promise<User[]>;
  revoke(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<boolean>;
}
