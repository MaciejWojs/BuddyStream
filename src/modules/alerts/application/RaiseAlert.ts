import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { AlertKind } from '../domain/AlertKind';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';

export class RaiseAlert {
  constructor(
    private readonly alertSettingsRepository: IAlertSettingsRepository,
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  /** A test is shown also when the streamer has this kind turned off. */
  async execute(streamerId: UserId, kind: AlertKind, userId: UserId, { isTest = false } = {}) {
    const { enabled, imageKey, message, soundKey, volume } = await this.alertSettingsRepository.find(streamerId, kind);
    if (!enabled && !isTest) {
      return;
    }
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }
    await this.events.publish('alert.raised', {
      imageKey,
      message: message.value,
      nick: user.username.value,
      soundKey,
      streamerId,
      volume
    });
  }
}
