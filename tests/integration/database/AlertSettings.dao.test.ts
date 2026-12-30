import { expect, it } from 'bun:test';

import { eq, sql } from 'drizzle-orm';

import { alertSettings } from '@/infrastructure/db/schema/alert-settings';
import { users } from '@/infrastructure/db/schema/users';
import { AlertSettingsDao } from '@/modules/alerts/infrastructure/dao/AlertSettings.dao';

import { saveUser } from './fixtures';
import { committed, rolledBack } from './postgres';

const defaults = { enabled: true, kind: 'follow', message: 'Cześć' } as const;

it(
  'AlertSettingsDao keeps one row for each user and kind',
  rolledBack(async (db) => {
    const settings = new AlertSettingsDao(db);
    const [ada, bob] = [await saveUser(db, 'ada'), await saveUser(db, 'bob')];
    const row = { ...defaults, user_id: ada.id };
    await settings.change({ ...row, kind: 'ban' }, (current) => current);
    await settings.change({ ...row, user_id: bob.id }, (current) => current);
    const before = await settings.change(row, (current) => ({
      ...current,
      enabled: false,
      image_key: 'alerts/a.gif',
      message: 'Witaj',
      sound_key: 'alerts/a.mp3',
      sound_seconds: 30,
      volume: 500
    }));
    expect(before).toMatchObject(row);

    const saved = await settings.findByUserId(ada.id);
    expect(saved).toHaveLength(2);
    expect(saved.find(({ kind }) => kind === 'follow')).toMatchObject({
      enabled: false,
      image_key: 'alerts/a.gif',
      message: 'Witaj',
      sound_key: 'alerts/a.mp3',
      sound_seconds: 30,
      volume: 500
    });
  })
);

it(
  'AlertSettingsDao loses none of the changes made at once',
  committed(async (db) => {
    const settings = new AlertSettingsDao(db);
    const ada = await saveUser(db, 'ada');
    const row = { ...defaults, message: '', user_id: ada.id };
    const add = () => settings.change(row, (current) => ({ ...current, message: `${current.message}x` }));
    await Promise.all(Array.from({ length: 8 }, add));

    const [saved] = await settings.findByUserId(ada.id);
    await db.delete(users).where(eq(users.id, ada.id));
    expect(saved!.message).toBe('x'.repeat(8));
  })
);

it(
  'the migration to shorter messages cuts only those that are too long',
  rolledBack(async (db) => {
    const ada = await saveUser(db, 'ada');
    await db.execute(sql`ALTER TABLE alert_settings ALTER COLUMN message TYPE varchar(200)`);
    // The cut falls behind a space.
    const long = `${'ż'.repeat(99)} ${'x'.repeat(100)}`;
    await db.insert(alertSettings).values([
      { ...defaults, kind: 'follow', message: long, user_id: ada.id },
      { ...defaults, kind: 'moderator', message: 'y'.repeat(100), user_id: ada.id }
    ]);

    const migration = await Bun.file('atlas/migrations/20261230232432_shorter_alert_messages.sql').text();
    for (const statement of migration.split(';\n').filter((text) => text.trim())) {
      await db.execute(sql.raw(statement));
    }

    const saved = await new AlertSettingsDao(db).findByUserId(ada.id);
    expect(Object.fromEntries(saved.map(({ kind, message }) => [kind, message]))).toEqual({
      follow: 'ż'.repeat(99),
      moderator: 'y'.repeat(100)
    });
  })
);
