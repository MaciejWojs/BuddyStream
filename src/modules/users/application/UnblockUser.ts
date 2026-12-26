import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';

import { IUserRepository } from '../domain/repositories/IUser.repository';
import { UserId } from '../domain/value-objects/UserId';

export class UnblockUser {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly requireGlobalPermission: RequireGlobalPermission
  ) {}

  async execute(actorId: UserId, userId: UserId) {
    await this.requireGlobalPermission.execute(actorId, 'user.manage');
    await this.userRepository.change(userId, (user) => user.unblock());
  }
}
