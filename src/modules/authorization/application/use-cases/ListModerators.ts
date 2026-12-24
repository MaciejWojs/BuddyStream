import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { IStreamerUserRoleRepository } from '../../domain/repositories/IStreamerUserRole.repository';
import { MODERATOR_ROLE_NAME } from '../seed/AuthorizationSeed';

export class ListModerators {
  constructor(
    private readonly streamerRoleRepository: IStreamerRoleRepository,
    private readonly streamerUserRoleRepository: IStreamerUserRoleRepository
  ) {}

  async execute(streamerId: UserId) {
    const role = await this.streamerRoleRepository.findByName(MODERATOR_ROLE_NAME);
    if (!role) {
      throw new AuthorizationError('role.streamer.not_found');
    }
    return this.streamerUserRoleRepository.listUsers(streamerId, role.id);
  }
}
