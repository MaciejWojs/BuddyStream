import { describe, expect, it } from 'bun:test';

import { UserSettingsDao } from '@/modules/settings/infrastructure/UserSettings.dao';

import { saveUser } from './fixtures';
import { rolledBack } from './postgres';

describe('UserSettingsDao', () => {
  it(
    'keeps what a change does not mention',
    rolledBack(async (db) => {
      const settings = new UserSettingsDao(db);
      const [ada, bob] = [await saveUser(db, 'ada'), await saveUser(db, 'bob')];
      expect(await settings.findByUserId(ada.id)).toBeUndefined();

      expect(await settings.change(ada.id, { language: 'pl', notifies_streams: undefined })).toMatchObject({
        chat_large: false,
        chat_times: true,
        language: 'pl',
        notifies_streams: true,
        updated_at: expect.any(Date)
      });
      await settings.change(bob.id, { chat_times: false });
      await settings.change(ada.id, { chat_large: true, language: undefined });

      expect(await settings.findByUserId(ada.id)).toMatchObject({ chat_large: true, chat_times: true, language: 'pl' });
      expect(await settings.findByUserId(bob.id)).toMatchObject({ chat_large: false, chat_times: false });
    })
  );
});
