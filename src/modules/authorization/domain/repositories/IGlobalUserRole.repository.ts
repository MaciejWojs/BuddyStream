import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { GlobalRoleId } from '../value-objects/roles/GlobalRoleId';

export interface IGlobalUserRoleRepository {
  grant(userId: UserId, globalRoleId: GlobalRoleId): Promise<boolean>;
  listRoleIds(userId: UserId): Promise<GlobalRoleId[]>;
  revoke(userId: UserId, globalRoleId: GlobalRoleId): Promise<boolean>;
}
