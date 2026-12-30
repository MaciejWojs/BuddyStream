import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AlertKind } from '../domain/AlertKind';
import { defaultAlertMessages } from '../domain/alertMessages';

export class RaiseAlert {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(streamerId: UserId, kind: AlertKind, userId: UserId) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }
    await this.events.publish('alert.raised', {
      message: defaultAlertMessages[kind],
      nick: user.username.value,
      streamerId
    });
  }
}
