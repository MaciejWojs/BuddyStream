import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IGlobalRoleRepository } from '../../domain/repositories/IGlobalRole.repository';
import { IGlobalUserRoleRepository } from '../../domain/repositories/IGlobalUserRole.repository';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';

export class AssignGlobalRole {
  constructor(
    private readonly globalRoleRepository: IGlobalRoleRepository,
    private readonly globalUserRoleRepository: IGlobalUserRoleRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(userId: UserId, globalRoleId: GlobalRoleId) {
    const [user, role] = await Promise.all([
      this.userRepository.findById(userId),
      this.globalRoleRepository.findById(globalRoleId)
    ]);
    if (!user) {
      throw new AuthorizationError('role.assignment.user_not_found');
    }
    if (!role) {
      throw new AuthorizationError('role.global.not_found');
    }

    const granted = await this.globalUserRoleRepository.grant(userId, globalRoleId);
    if (!granted) {
      throw new AuthorizationError('role.assignment.already_exists');
    }
    await this.events.publish('authorization.roles.changed', { userId });
  }
}
