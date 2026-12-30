import { and, eq } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { alertSettings } from '@/infrastructure/db/schema/alert-settings';

import { AlertSettingsInsert, AlertSettingsSelect, IAlertSettingsDao } from './IAlertSettings.dao';

export class AlertSettingsDao implements IAlertSettingsDao {
  constructor(private readonly db: DatabaseClient) {}

  async change(defaults: AlertSettingsInsert, decide: (settings: AlertSettingsSelect) => AlertSettingsInsert) {
    const isChanged = and(eq(alertSettings.user_id, defaults.user_id), eq(alertSettings.kind, defaults.kind));
    return this.db.transaction(async (tx) => {
      // Without a row there would be nothing to lock, and two first changes could overwrite each other.
      await tx.insert(alertSettings).values(defaults).onConflictDoNothing();
      const [current] = await tx.select().from(alertSettings).where(isChanged).for('update');
      await tx
        .update(alertSettings)
        .set({ ...decide(current!), updated_at: new Date() })
        .where(isChanged);
      return current!;
    });
  }

  async findByUserId(userId: string) {
    return this.db.select().from(alertSettings).where(eq(alertSettings.user_id, userId));
  }
}
