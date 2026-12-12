import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamerRoleId } from '../value-objects/roles/StreamerRoleId';

export interface IStreamerUserRoleRepository {
  find(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<boolean>;
  grant(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<void>;
  listRoleIds(streamerId: UserId, userId: UserId): Promise<StreamerRoleId[]>;
  revoke(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<boolean>;
}
