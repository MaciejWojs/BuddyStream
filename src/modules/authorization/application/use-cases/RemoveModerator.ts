import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { MODERATOR_ROLE_NAME } from '../seed/AuthorizationSeed';
import { RevokeStreamerRole } from './RevokeStreamerRole';

export class RemoveModerator {
  constructor(
    private readonly revokeStreamerRole: RevokeStreamerRole,
    private readonly streamerRoleRepository: IStreamerRoleRepository
  ) {}

  async execute(streamerId: UserId, userId: UserId) {
    const role = await this.streamerRoleRepository.findByName(MODERATOR_ROLE_NAME);
    if (!role) {
      throw new AuthorizationError('role.streamer.not_found');
    }
    await this.revokeStreamerRole.execute(streamerId, userId, role.id);
  }
}
