import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IUserSettingsRepository } from '../domain/IUserSettings.repository';

export class GetUserSettings {
  constructor(private readonly userSettingsRepository: IUserSettingsRepository) {}

  execute(userId: UserId) {
    return this.userSettingsRepository.find(userId);
  }
}
