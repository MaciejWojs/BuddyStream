import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { GetGlobalUserPermission } from './GetGlobalUserPermission';

export class RequireGlobalPermission {
  constructor(private readonly getGlobalUserPermission: GetGlobalUserPermission) {}

  async allows(userId: UserId, code: string) {
    const permission = await this.getGlobalUserPermission.execute(userId, new PermissionCode(code));
    return permission !== null;
  }

  async execute(userId: UserId, code: string) {
    const isAllowed = await this.allows(userId, code);
    if (!isAllowed) {
      throw new AuthorizationError('permission.denied');
    }
  }
}
