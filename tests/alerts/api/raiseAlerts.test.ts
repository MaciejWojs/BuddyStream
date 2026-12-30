import { expect, it } from 'bun:test';

import { memoryExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { raiseAlerts } from '@/modules/alerts/api/raiseAlerts';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

async function setup() {
  const { events, repositories, useCases, users } = appTest();
  const ada = account('ada', 'ada@example.com');
  const bob = account('bob', 'bob@example.com');
  await Promise.all([users.save(ada), users.save(bob), new AuthorizationSeed(repositories).execute()]);
  raiseAlerts(events, useCases.alerts.raiseAlert(), memoryExpiringStore());
  const raised: unknown[] = [];
  events.on('alert.raised', ({ message, nick, streamerId }) => {
    raised.push([streamerId.value, message, nick]);
  });
  return { ada, bob, raised, useCases };
}

it('raises an alert about a new follower, but not when they follow again', async () => {
  const { ada, bob, raised, useCases } = await setup();
  await useCases.follows.followUser().execute(bob.userId, ada.userId);
  await Bun.sleep(0);
  await useCases.follows.unfollowUser().execute(bob.userId, ada.userId);
  await useCases.follows.followUser().execute(bob.userId, ada.userId);
  await Bun.sleep(0);

  expect(raised).toEqual([[ada.userId.value, '{nick} obserwuje kanał', 'bob']]);
});

it('raises an alert about a new moderator', async () => {
  const { ada, bob, raised, useCases } = await setup();
  await useCases.authorization.addModerator().execute(ada.userId, bob.username);

  expect(raised).toEqual([[ada.userId.value, '{nick} dołącza do moderatorów', 'bob']]);
});
