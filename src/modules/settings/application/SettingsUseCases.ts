import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { ChangeUserSettings } from './ChangeUserSettings';
import { GetUserSettings } from './GetUserSettings';

export class SettingsUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  changeUserSettings() {
    return new ChangeUserSettings(this.repositories.userSettingsRepository());
  }

  getUserSettings() {
    return new GetUserSettings(this.repositories.userSettingsRepository());
  }
}
