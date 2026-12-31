import { describe, expect, it } from 'bun:test';

import { NotificationDao } from '@/modules/notifications/infrastructure/dao/Notification.dao';
import { UserSettingsDao } from '@/modules/settings/infrastructure/UserSettings.dao';

import { follow, saveLive, saveUser } from './fixtures';
import { rolledBack } from './postgres';

const EVER = new Date(0);

describe('NotificationDao', () => {
  it(
    'adds one for each follower, also when it is called again',
    rolledBack(async (db) => {
      const notifications = new NotificationDao(db);
      const { owner, stream } = await saveLive(db, 'ada', { title: 'Wieczór' });
      const [bob, eve, other] = [await saveUser(db, 'bob'), await saveUser(db, 'eve'), await saveUser(db, 'other')];
      await follow(db, bob.id, owner.id);
      await follow(db, eve.id, owner.id);

      expect((await notifications.addForFollowers(stream.id, owner.id)).sort()).toEqual([bob.id, eve.id].sort());
      expect(await notifications.addForFollowers(stream.id, owner.id)).toEqual([]);

      expect(await notifications.findRecent(bob.id, EVER, 10)).toEqual([
        {
          owner: { avatarKey: null, avatarPlaceholder: null, id: owner.id, username: 'ada' },
          readAt: null,
          startedAt: stream.published_at!,
          streamId: stream.id,
          title: 'Wieczór'
        }
      ]);
      expect(await notifications.findRecent(other.id, EVER, 10)).toEqual([]);
    })
  );

  it(
    'leaves out only who has turned them off',
    rolledBack(async (db) => {
      const settings = new UserSettingsDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      const [bob, eve, joe] = [await saveUser(db, 'bob'), await saveUser(db, 'eve'), await saveUser(db, 'joe')];
      for (const { id } of [bob, eve, joe]) {
        await follow(db, id, owner.id);
      }
      await settings.change(bob.id, { notifies_streams: false });
      await settings.change(eve.id, { chat_large: true });

      const told = await new NotificationDao(db).addForFollowers(stream.id, owner.id);
      expect(told.sort()).toEqual([eve.id, joe.id].sort());
    })
  );

  it(
    'marks as read and deletes only what it was asked for',
    rolledBack(async (db) => {
      const notifications = new NotificationDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      const [bob, eve] = [await saveUser(db, 'bob'), await saveUser(db, 'eve')];
      await follow(db, bob.id, owner.id);
      await follow(db, eve.id, owner.id);
      await notifications.addForFollowers(stream.id, owner.id);

      await notifications.markAllRead(bob.id);
      expect(await notifications.findRecent(bob.id, EVER, 10)).toMatchObject([{ readAt: expect.any(Date) }]);
      expect(await notifications.findRecent(eve.id, EVER, 10)).toMatchObject([{ readAt: null }]);

      await notifications.deleteBefore(EVER);
      expect(await notifications.findRecent(eve.id, EVER, 10)).toHaveLength(1);
      await notifications.deleteBefore(new Date(Date.now() + 60_000));
      expect(await notifications.findRecent(eve.id, EVER, 10)).toEqual([]);
    })
  );
});
