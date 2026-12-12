import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { GlobalRole } from '../../domain/entities/GlobalRole';
import { IGlobalRoleRepository } from '../../domain/repositories/IGlobalRole.repository';
import { IGlobalUserRoleRepository } from '../../domain/repositories/IGlobalUserRole.repository';

export class GetGlobalUserRoles {
  constructor(
    private readonly globalRoleRepository: IGlobalRoleRepository,
    private readonly globalUserRoleRepository: IGlobalUserRoleRepository
  ) {}

  async execute(userId: UserId): Promise<GlobalRole[]> {
    const roleIds = await this.globalUserRoleRepository.listRoleIds(userId);
    const roles = await Promise.all(roleIds.map((id) => this.globalRoleRepository.findById(id)));
    return roles.filter((role) => role !== null);
  }
}
