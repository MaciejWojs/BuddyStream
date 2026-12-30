import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';

export class ListAlertSettings {
  constructor(private readonly alertSettingsRepository: IAlertSettingsRepository) {}

  async execute(streamerId: UserId) {
    return this.alertSettingsRepository.findAll(streamerId);
  }
}
