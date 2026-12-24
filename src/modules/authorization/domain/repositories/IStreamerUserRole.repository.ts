import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamerRoleId } from '../value-objects/roles/StreamerRoleId';

export interface IStreamerUserRoleRepository {
  grant(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<boolean>;
  listRoleIds(streamerId: UserId, userId: UserId): Promise<StreamerRoleId[]>;
  revoke(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId): Promise<boolean>;
}
