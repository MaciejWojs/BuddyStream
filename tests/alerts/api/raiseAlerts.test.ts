import { expect, it } from 'bun:test';

import { memoryExpiringStore } from '@/infrastructure/key-value/memoryExpiringStore';
import { raiseAlerts } from '@/modules/alerts/api/raiseAlerts';
import { AlertMessage } from '@/modules/alerts/domain/value-objects/AlertMessage';
import { AuthorizationSeed } from '@/modules/authorization/application/seed/AuthorizationSeed';
import { ChatBlockDuration } from '@/modules/chat/domain/value-objects/ChatBlockDuration';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { liveMessage } from '../../chat/application/fixtures';

function listen() {
  const { events, repositories, useCases } = appTest();
  raiseAlerts(events, useCases.alerts.raiseAlert(), repositories.channelRepository(), memoryExpiringStore());
  const raised: unknown[] = [];
  events.on('alert.raised', ({ alert, streamerId }) => {
    raised.push([streamerId.value, alert.message, alert.nick]);
  });
  return raised;
}

async function setup() {
  const { repositories, useCases, users } = appTest();
  const ada = account('ada', 'ada@example.com');
  const bob = account('bob', 'bob@example.com');
  await Promise.all([users.save(ada), users.save(bob), new AuthorizationSeed(repositories).execute()]);
  return { ada, bob, raised: listen(), useCases };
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
  await Bun.sleep(0);

  expect(raised).toEqual([[ada.userId.value, '{nick} dołącza do moderatorów', 'bob']]);
});

it('raises an alert about a ban only when the streamer has turned it on', async () => {
  const { author, owner, stream, useCases } = await liveMessage();
  const raised = listen();
  const ban = async () => {
    const command = useCases.chat.blockChatUser();
    await command.execute(stream.channelId, author.userId, new ChatBlockDuration(60), owner.userId);
    await Bun.sleep(0);
  };
  await ban();
  expect(raised).toEqual([]);

  const change = useCases.alerts.changeAlertSettings();
  await change.execute(owner.userId, 'ban', true, new AlertMessage('Żegnaj, {nick}!'), 100);
  await ban();
  expect(raised).toEqual([[owner.userId.value, 'Żegnaj, {nick}!', 'bob']]);
});

it('raises no alert of a kind that the streamer has turned off', async () => {
  const { ada, bob, raised, useCases } = await setup();
  const change = useCases.alerts.changeAlertSettings();
  await change.execute(ada.userId, 'moderator', false, new AlertMessage('{nick}'), 100);
  await useCases.authorization.addModerator().execute(ada.userId, bob.username);
  await Bun.sleep(0);
  expect(raised).toEqual([]);
});

it('raises an alert only about the first of many followers', async () => {
  const { ada, bob, raised, useCases } = await setup();
  const eve = account('eve', 'eve@example.com');
  await appTest().users.save(eve);
  await useCases.follows.followUser().execute(bob.userId, ada.userId);
  await useCases.follows.followUser().execute(eve.userId, ada.userId);
  await Bun.sleep(0);

  expect(raised).toHaveLength(1);
  expect((await useCases.alerts.findAlertQueue().execute(ada.userId)).waiting).toEqual([]);
});
