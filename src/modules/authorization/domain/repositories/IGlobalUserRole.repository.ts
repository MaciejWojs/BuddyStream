import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { PermissionCode } from '../value-objects/permissions/PermissionCode';
import { GlobalRoleId } from '../value-objects/roles/GlobalRoleId';

export interface IGlobalUserRoleRepository {
  grant(userId: UserId, globalRoleId: GlobalRoleId): Promise<boolean>;
  /** The codes that the user has from all the roles, without repeats. */
  listPermissionCodes(userId: UserId): Promise<PermissionCode[]>;
  listRoleIds(userId: UserId): Promise<GlobalRoleId[]>;
  revoke(userId: UserId, globalRoleId: GlobalRoleId): Promise<boolean>;
}
