import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { IUserSettingsRepository } from '../domain/IUserSettings.repository';
import { defaultUserSettings, UserSettings } from '../domain/UserSettings';
import { IUserSettingsDao, UserSettingsSelect } from './IUserSettings.dao';

function toDomain(row: UserSettingsSelect): UserSettings {
  return {
    chatLarge: row.chat_large,
    chatTimes: row.chat_times,
    language: row.language,
    notifiesStreams: row.notifies_streams
  };
}

export class UserSettingsRepository implements IUserSettingsRepository {
  constructor(private readonly userSettingsDao: IUserSettingsDao) {}

  async change(userId: UserId, { chatLarge, chatTimes, language, notifiesStreams }: Partial<UserSettings>) {
    // Drizzle leaves out what is `undefined`.
    const row = await this.userSettingsDao.change(userId.value, {
      chat_large: chatLarge,
      chat_times: chatTimes,
      language,
      notifies_streams: notifiesStreams
    });
    return toDomain(row);
  }

  async find(userId: UserId) {
    const row = await this.userSettingsDao.findByUserId(userId.value);
    return row ? toDomain(row) : defaultUserSettings;
  }
}
