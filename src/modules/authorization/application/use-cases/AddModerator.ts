import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IStreamerRoleRepository } from '../../domain/repositories/IStreamerRole.repository';
import { MODERATOR_ROLE_NAME } from '../seed/AuthorizationSeed';
import { AssignStreamerRole } from './AssignStreamerRole';

export class AddModerator {
  constructor(
    private readonly assignStreamerRole: AssignStreamerRole,
    private readonly streamerRoleRepository: IStreamerRoleRepository,
    private readonly userRepository: IUserRepository
  ) {}

  async execute(streamerId: UserId, username: Username) {
    const [role, user] = await Promise.all([
      this.streamerRoleRepository.findByName(MODERATOR_ROLE_NAME),
      this.userRepository.findByUsername(username)
    ]);
    if (!role) {
      throw new AuthorizationError('role.streamer.not_found');
    }
    if (!user) {
      throw new AuthorizationError('role.assignment.user_not_found');
    }
    await this.assignStreamerRole.execute(streamerId, user.userId, role.id);
    return user;
  }
}
