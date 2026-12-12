import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { StreamerRole } from '../../domain/entities/StreamerRole';
import { IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { IStreamerUserRoleRepository } from '../../domain/repositories/IStreamerUserRole.repository';

export class GetStreamerUserRoles {
  constructor(
    private readonly streamerRoleRepository: IStreamerRoleRepository,
    private readonly streamerUserRoleRepository: IStreamerUserRoleRepository
  ) {}

  async execute(userId: UserId, streamerId: UserId): Promise<StreamerRole[]> {
    const roleIds = await this.streamerUserRoleRepository.listRoleIds(streamerId, userId);
    const roles = await Promise.all(roleIds.map((id) => this.streamerRoleRepository.findById(id)));
    return roles.filter((role) => role !== null);
  }
}
