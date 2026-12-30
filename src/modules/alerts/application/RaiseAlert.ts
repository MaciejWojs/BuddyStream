import { randomUUIDv7 } from 'bun';

import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../domain/AlertKind';
import { IAlertQueue } from '../domain/repositories/IAlertQueue';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';
import { PlayNextAlert } from './PlayNextAlert';

export class RaiseAlert {
  constructor(
    private readonly alertSettingsRepository: IAlertSettingsRepository,
    private readonly userRepository: IUserRepository,
    private readonly alertQueue: IAlertQueue,
    private readonly playNextAlert: PlayNextAlert
  ) {}

  /** A test is shown also when the streamer has this kind turned off. */
  async execute(streamerId: UserId, kind: AlertKind, userId: UserId, { isTest = false } = {}) {
    const settings = await this.alertSettingsRepository.find(streamerId, kind);
    if (!settings.enabled && !isTest) {
      return;
    }
    // Many at once, such as after a raid or while the chat is cleaned up. Moderators are few and the streamer adds them.
    if (!isTest && kind !== 'moderator' && !(await this.alertQueue.letIn(streamerId, kind))) {
      return;
    }
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserError('user.not_found');
    }
    await this.alertQueue.add(streamerId, {
      id: randomUUIDv7(),
      imageKey: settings.imageKey,
      kind,
      message: settings.message.value,
      nick: user.username.value,
      seconds: settings.shownSeconds,
      soundKey: settings.soundKey,
      volume: settings.volume
    });
    await this.playNextAlert.execute(streamerId);
  }
}
