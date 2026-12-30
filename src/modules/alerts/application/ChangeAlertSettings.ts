import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { AlertKind } from '../domain/AlertKind';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';
import { AlertMessage } from '../domain/value-objects/AlertMessage';

export class ChangeAlertSettings {
  constructor(private readonly alertSettingsRepository: IAlertSettingsRepository) {}

  async execute(streamerId: UserId, kind: AlertKind, enabled: boolean, message: AlertMessage, volume: number) {
    await this.alertSettingsRepository.change(streamerId, kind, (settings) =>
      settings.change(enabled, message, volume)
    );
  }
}
