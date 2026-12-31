import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IUserSettingsRepository } from '../domain/IUserSettings.repository';
import { UserSettings } from '../domain/UserSettings';

export class ChangeUserSettings {
  constructor(private readonly userSettingsRepository: IUserSettingsRepository) {}

  execute(userId: UserId, changes: Partial<UserSettings>) {
    return this.userSettingsRepository.change(userId, changes);
  }
}
