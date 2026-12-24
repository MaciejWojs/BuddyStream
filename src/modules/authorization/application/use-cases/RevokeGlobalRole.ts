import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AuthorizationError } from '../../domain/errors/AuthorizationErrors';
import { IGlobalRoleRepository } from '../../domain/repositories/IGlobalRole.repository';
import { IGlobalUserRoleRepository } from '../../domain/repositories/IGlobalUserRole.repository';
import { GlobalRoleId } from '../../domain/value-objects/roles/GlobalRoleId';

export class RevokeGlobalRole {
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

    const revoked = await this.globalUserRoleRepository.revoke(userId, globalRoleId);
    if (!revoked) {
      throw new AuthorizationError('role.assignment.not_found');
    }
    await this.events.publish('authorization.roles.changed', { userId });
  }
}
