import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { RequireGlobalPermission } from '@/modules/authorization/application/use-cases/RequireGlobalPermission';
import { TakeOffAir } from '@/modules/streams/application/usecases/TakeOffAir';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { UserError } from '../domain/errors/UserErrors';
import { UserId } from '../domain/value-objects/UserId';
import { Username } from '../domain/value-objects/Username';

/** Signs the user out everywhere, ends their stream and lets them do neither again. Safe to repeat after a failure. */
export class BlockUser {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly requireGlobalPermission: RequireGlobalPermission,
    private readonly takeOffAir: TakeOffAir,
    private readonly events: IDomainEvents
  ) {}

  async execute(actorId: UserId, username: Username) {
    await this.requireGlobalPermission.execute(actorId, 'user.manage');
    const user = await this.repositories.userRepository().findByUsername(username);
    if (!user) {
      throw new UserError('user.not_found');
    }
    const isProtected = await this.requireGlobalPermission.allows(user.userId, 'user.manage');
    if (isProtected) {
      throw new UserError('user.block.protected');
    }

    const { blocked, sessionIds } = await this.repositories.transaction(async (repositories) => ({
      blocked: await repositories.userRepository().change(user.userId, (current) => current.block()),
      sessionIds: await repositories.refreshTokenRepository().revokeAll(user.userId)
    }));
    await Promise.all(sessionIds.map((sessionId) => this.events.publish('auth.session.ended', { sessionId })));

    const channel = await this.repositories.channelRepository().findByOwnerId(user.userId);
    if (channel) {
      await this.takeOffAir.execute(channel);
    }
    return blocked;
  }
}
