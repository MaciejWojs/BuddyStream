import {
  type IUserSettingsDao,
  type UserSettingsChanges,
  type UserSettingsSelect
} from '@/modules/settings/infrastructure/IUserSettings.dao';

export class UserSettingsDaoTest implements IUserSettingsDao {
  readonly rows = new Map<string, UserSettingsSelect>();

  async change(userId: string, changes: UserSettingsChanges) {
    const current = this.rows.get(userId) ?? {
      chat_large: false,
      chat_times: true,
      created_at: new Date(),
      language: null,
      notifies_streams: true,
      updated_at: null,
      user_id: userId
    };
    const changed = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
    const row = { ...current, ...changed, updated_at: new Date() };
    this.rows.set(userId, row);
    return row;
  }

  async findByUserId(userId: string) {
    return this.rows.get(userId);
  }
}
