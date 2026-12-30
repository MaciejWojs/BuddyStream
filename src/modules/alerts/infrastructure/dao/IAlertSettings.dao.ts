import { alertSettings } from '@/infrastructure/db/schema/alert-settings';

export type AlertSettingsSelect = typeof alertSettings.$inferSelect;

export type AlertSettingsInsert = typeof alertSettings.$inferInsert;

export interface IAlertSettingsDao {
  /** Gives the row from before the change. */
  change(
    defaults: AlertSettingsInsert,
    decide: (settings: AlertSettingsSelect) => AlertSettingsInsert
  ): Promise<AlertSettingsSelect>;
  findByUserId(userId: string): Promise<AlertSettingsSelect[]>;
}
