import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { GlobalRoleId } from '../value-objects/roles/GlobalRoleId';

export interface IGlobalUserRoleRepository {
  find(userId: UserId, globalRoleId: GlobalRoleId): Promise<boolean>;
  grant(userId: UserId, globalRoleId: GlobalRoleId): Promise<void>;
  listRoleIds(userId: UserId): Promise<GlobalRoleId[]>;
  revoke(userId: UserId, globalRoleId: GlobalRoleId): Promise<boolean>;
}
