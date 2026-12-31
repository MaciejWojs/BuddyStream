import { eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { userSettings } from '@/infrastructure/db/schema/user-settings';

import { IUserSettingsDao, UserSettingsChanges } from './IUserSettings.dao';

export class UserSettingsDao implements IUserSettingsDao {
  constructor(private readonly db: DatabaseClient) {}

  async change(userId: string, changes: UserSettingsChanges) {
    const values = { ...changes, updated_at: new Date() };
    const [row] = await this.db
      .insert(userSettings)
      .values({ ...values, user_id: userId })
      .onConflictDoUpdate({ set: values, target: userSettings.user_id })
      .returning();
    return row!;
  }

  async findByUserId(userId: string) {
    const [row] = await this.db.select().from(userSettings).where(eq(userSettings.user_id, userId));
    return row;
  }
}
