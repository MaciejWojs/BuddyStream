import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IGlobalUserRoleRepository } from '../../domain/repositories/IGlobalUserRole.repository';

/** The codes that the user has on the whole platform. */
export class ListGlobalPermissions {
  constructor(private readonly globalUserRoleRepository: IGlobalUserRoleRepository) {}

  async execute(userId: UserId) {
    const codes = await this.globalUserRoleRepository.listPermissionCodes(userId);
    return codes.map((code) => code.value);
  }
}
