import { describe, expect, it, spyOn } from 'bun:test';

import { DomainEvents, domainEventsChannel } from '@/infrastructure/events/DomainEvents';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { RefreshTokenId } from '@/modules/auth/domain/value-objects/RefreshTokenId';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChatBlock } from '@/modules/chat/domain/entities/ChatBlock';
import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { ThumbnailKey } from '@/modules/streams/domain/value-objects/ThumbnailKey';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { type DomainEvent, type DomainEventName, domainEvents } from '@/shared/domain/events/domainEvents';

import { queuedAlert } from '../../alerts/queuedAlert';
import { KeyValueClientTest } from '../key-value/KeyValueClientTest';

const type = 'auth.session.ended';
const event = { sessionId: new RefreshTokenId() };

describe('DomainEvents', () => {
  it('gives the event to every handler of its type and waits for them', async () => {
    const events = new DomainEvents();
    const received: unknown[] = [];
    events.on(type, async (payload) => {
      await Bun.sleep(1);
      received.push(['slow', payload]);
    });
    events.on(type, (payload) => {
      received.push(['fast', payload]);
    });

    await events.publish(type, event);

    expect(received).toEqual([
      ['fast', event],
      ['slow', event]
    ]);
  });

  it('keeps a failing handler away from the others and from the publisher', async () => {
    const events = new DomainEvents();
    const received: unknown[] = [];
    events.on(type, () => {
      throw new Error('sync');
    });
    events.on(type, () => Promise.reject(new Error('async')));
    events.on(type, (payload) => {
      received.push(payload);
    });
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    try {
      await events.publish(type, event);
      expect(logged).toHaveBeenCalledTimes(2);
    } finally {
      logged.mockRestore();
    }

    expect(received).toEqual([event]);
  });

  it('accepts an event that nobody handles', async () => {
    expect(await new DomainEvents().publish(type, event)).toBeUndefined();
  });

  it('rejects an id of another kind, which the compiler accepts', async () => {
    const events = new DomainEvents();
    const received: unknown[] = [];
    events.on('chat.block.lifted', (payload) => {
      received.push(payload);
    });
    const userId = new UserId();
    const channelId = new ChannelId();
    const streamId = new StreamId();
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    try {
      await events.publish('chat.block.lifted', { channelId: new StreamId(), streamId, userId });
      expect(logged).toHaveBeenCalledTimes(1);
    } finally {
      logged.mockRestore();
    }
    await events.publish('chat.block.lifted', { channelId, streamId, userId });

    expect(received).toEqual([{ channelId, streamId, userId }]);
  });
});

describe('DomainEvents between instances', () => {
  const at = new Date('2026-12-19T12:00:00.123Z');
  const message = new ChatMessage(
    new ChatMessageId(),
    new StreamId(),
    new UserId(),
    new ChatMessageBody('Zażółć'),
    null,
    at,
    at
  );
  const author = {
    avatarKey: 'avatars/bob.webp',
    avatarPlaceholder: 'aGFzaA==',
    id: message.authorId,
    username: new Username('bob')
  };
  const deleted = new ChatMessage(message.id, message.streamId, message.authorId, message.body, at, at, at);
  const examples: { [K in DomainEventName]: DomainEvent<K> } = {
    'alert.queue.changed': { playing: queuedAlert(), streamerId: new UserId(), waiting: [queuedAlert()] },
    'alert.raised': { alert: queuedAlert(), streamerId: new UserId() },
    'alert.skipped': { streamerId: new UserId() },
    'auth.session.ended': event,
    'image.processed': {
      context: { alert: 'follow', kind: 'alert', userId: new UserId().value },
      image: { key: 'alerts/a', placeholder: 'data:image/png;base64,' }
    },
    'authorization.moderator.added': { streamerId: new UserId(), user: author },
    'authorization.roles.changed': { userId: new UserId() },
    'chat.block.lifted': { channelId: new ChannelId(), streamId: new StreamId(), userId: new UserId() },
    'chat.block.placed': {
      block: new ChatBlock(new ChannelId(), new UserId(), new UserId(), at, at),
      streamId: new StreamId(),
      user: author
    },
    'chat.message.deleted': { message: deleted },
    'chat.message.edited': { message },
    'chat.message.restored': { author, message },
    'chat.message.sent': { author, message },
    'chat.overlay.tested': { body: message.body, streamer: author },
    'chat.reactions.changed': { dislikes: 1, likes: 2, streamId: new StreamId() },
    'follow.created': { followeeId: new UserId(), followerId: new UserId() },
    'stream.changed': {
      appearance: {
        description: new StreamDescription('Rozmowa'),
        thumbnailKey: new ThumbnailKey('thumbnails/1'),
        thumbnailPlaceholder: 'aGFzaA==',
        title: new StreamTitle('Noc')
      },
      streamId: new StreamId()
    },
    'stream.ended': { endedAt: at, streamId: new StreamId() },
    'stream.started': {
      followerIds: [new UserId(), new UserId()],
      owner: { avatarKey: null, avatarPlaceholder: null, id: new UserId(), username: new Username('ada') },
      startedAt: at,
      streamId: new StreamId(),
      title: new StreamTitle('Wieczór')
    }
  };
  const names = Object.keys(domainEvents) as DomainEventName[];

  async function instances() {
    const root = KeyValueClientTest.create();
    const sent: string[] = [];
    await root.duplicate().subscribe(domainEventsChannel, (raw) => {
      sent.push(raw);
    });
    const open = async (id: string) => {
      const events = new DomainEvents();
      await events.join(new KeyValueStore(root.duplicate(), root.duplicate()), id);
      return events;
    };
    return { first: await open('a'), root, second: await open('b'), sent };
  }

  it.each(names)('%s arrives as the same domain objects, once on each instance', async (name) => {
    const { first, second } = await instances();
    const received: [string, unknown][] = [];
    first.onEveryInstance(name, (payload) => {
      received.push(['first', payload]);
    });
    second.onEveryInstance(name, (payload) => {
      received.push(['second', payload]);
    });

    await first.publish(name, examples[name]);
    await Bun.sleep(0);

    expect(received.map(([instance]) => instance).sort()).toEqual(['first', 'second']);
    for (const [, payload] of received) {
      expect(payload).toStrictEqual(examples[name]);
    }
  });

  it('sends nothing when only this instance has to react', async () => {
    const { first, second, sent } = await instances();
    const received: string[] = [];
    first.on(type, () => {
      received.push('first');
    });
    second.on(type, () => {
      received.push('second');
    });

    await first.publish(type, event);
    await Bun.sleep(0);

    expect(received).toEqual(['first']);
    expect(sent).toEqual([]);
  });

  it('runs a local handler only where the event happened, also when the event is sent', async () => {
    const { first, second, sent } = await instances();
    const received: string[] = [];
    for (const [id, events] of Object.entries({ first, second })) {
      events.on(type, () => {
        received.push(`${id} once`);
      });
      events.onEveryInstance(type, () => {
        received.push(`${id} everywhere`);
      });
    }

    await first.publish(type, event);
    await Bun.sleep(0);

    expect(received.sort()).toEqual(['first everywhere', 'first once', 'second everywhere']);
    expect(sent).toHaveLength(1);
  });

  it('logs and drops what it cannot read from the channel', async () => {
    const { first, root } = await instances();
    const received: unknown[] = [];
    first.onEveryInstance(type, (payload) => {
      received.push(payload);
    });
    const rejected = [
      'not-json',
      JSON.stringify({ event: {}, name: type }),
      JSON.stringify({ event: {}, name: 'chat.unknown', origin: 'c' }),
      JSON.stringify({ event: { sessionId: 'not-a-uuid' }, name: type, origin: 'c' })
    ];
    const logged = spyOn(console, 'error').mockImplementation(() => {});
    try {
      for (const raw of rejected) {
        await root.duplicate().publish(domainEventsChannel, raw);
      }
      await Bun.sleep(0);
      // Both instances listen.
      expect(logged).toHaveBeenCalledTimes(2 * rejected.length);
    } finally {
      logged.mockRestore();
    }

    expect(received).toEqual([]);
  });

  it('accepts an event from an instance that does not send the time yet', async () => {
    const { first, root } = await instances();
    const received: unknown[] = [];
    first.onEveryInstance(type, (payload) => {
      received.push(payload);
    });

    const raw = JSON.stringify({ event: { sessionId: event.sessionId.value }, name: type, origin: 'c' });
    await root.duplicate().publish(domainEventsChannel, raw);
    await Bun.sleep(0);

    expect(received).toHaveLength(1);
  });

  it('does not wait for the channel, which may be without a connection', async () => {
    const { first, root } = await instances();
    const store = new KeyValueStore(root.duplicate(), root.duplicate());
    spyOn(store, 'publish').mockImplementation(() => new Promise(() => {}));
    await first.join(store, 'a');
    const received: unknown[] = [];
    first.onEveryInstance(type, (payload) => {
      received.push(payload);
    });

    await first.publish(type, event);

    expect(received).toEqual([event]);
  });
});
