import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { PermissionCode } from '../../domain/value-objects/permissions/PermissionCode';
import { GetGlobalUserPermission } from './GetGlobalUserPermission';

export class RequireGlobalPermission {
  constructor(private readonly getGlobalUserPermission: GetGlobalUserPermission) {}

  async execute(userId: UserId, code: string) {
    const permission = await this.getGlobalUserPermission.execute(userId, new PermissionCode(code));
    if (!permission) {
      throw new AuthorizationError('permission.denied');
    }
  }
}
