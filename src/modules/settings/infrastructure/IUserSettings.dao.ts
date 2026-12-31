import { userSettings } from '@/infrastructure/db/schema/user-settings';

export type UserSettingsSelect = typeof userSettings.$inferSelect;
export type UserSettingsChanges = Partial<
  Pick<UserSettingsSelect, 'chat_large' | 'chat_times' | 'language' | 'notifies_streams'>
>;

export interface IUserSettingsDao {
  change(userId: string, changes: UserSettingsChanges): Promise<UserSettingsSelect>;
  findByUserId(userId: string): Promise<UserSettingsSelect | undefined>;
}
