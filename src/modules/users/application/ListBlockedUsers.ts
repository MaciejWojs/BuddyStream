import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';

import { IUserRepository } from '../domain/repositories/IUser.repository';
import { UserId } from '../domain/value-objects/UserId';

export class ListBlockedUsers {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly requireGlobalPermission: RequireGlobalPermission
  ) {}

  async execute(actorId: UserId) {
    await this.requireGlobalPermission.execute(actorId, 'user.manage');
    return this.userRepository.findBlocked();
  }
}
