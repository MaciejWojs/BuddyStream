import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { IStreamerUserRoleRepository } from '../../domain/repositories/IStreamerUserRole.repository';
import { StreamerRoleId } from '../../domain/value-objects/roles/StreamerRoleId';

export class AssignStreamerRole {
  constructor(
    private readonly streamerRoleRepository: IStreamerRoleRepository,
    private readonly streamerUserRoleRepository: IStreamerUserRoleRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(streamerId: UserId, userId: UserId, streamerRoleId: StreamerRoleId) {
    if (streamerId.value === userId.value) {
      throw new AuthorizationError('role.streamer.self');
    }

    const [streamer, user, role] = await Promise.all([
      this.userRepository.findById(streamerId),
      this.userRepository.findById(userId),
      this.streamerRoleRepository.findById(streamerRoleId)
    ]);
    if (!streamer) {
      throw new AuthorizationError('role.assignment.streamer_not_found');
    }
    if (!user) {
      throw new AuthorizationError('role.assignment.user_not_found');
    }
    if (!role) {
      throw new AuthorizationError('role.streamer.not_found');
    }

    const granted = await this.streamerUserRoleRepository.grant(streamerId, userId, streamerRoleId);
    if (!granted) {
      throw new AuthorizationError('role.assignment.already_exists');
    }
    await this.events.publish('authorization.roles.changed', { userId });
  }
}
