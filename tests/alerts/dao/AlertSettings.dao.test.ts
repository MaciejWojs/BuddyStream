import {
  type AlertSettingsInsert,
  type AlertSettingsSelect,
  type IAlertSettingsDao
} from '@/modules/alerts/infrastructure/dao/IAlertSettings.dao';

export class AlertSettingsDaoTest implements IAlertSettingsDao {
  private readonly rows = new Map<string, AlertSettingsSelect>();

  async change(defaults: AlertSettingsInsert, decide: (settings: AlertSettingsSelect) => AlertSettingsInsert) {
    const key = `${defaults.user_id}:${defaults.kind}`;
    const current = this.rows.get(key) ?? {
      created_at: new Date(),
      image_key: null,
      sound_key: null,
      sound_seconds: null,
      updated_at: null,
      volume: 100,
      ...defaults
    };
    this.rows.set(key, { ...current, ...decide(current), updated_at: new Date() });
    return current;
  }

  async findByUserId(userId: string) {
    return [...this.rows.values()].filter((row) => row.user_id === userId);
  }
}
