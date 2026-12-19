import { describe, expect, it } from 'bun:test';

import { KeyValueClientTest } from '@/infrastructure/key-value/KeyValueClientTest';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChatBlock } from '@/modules/chat/domain/entities/ChatBlock';
import { ChatBlockDaoTest } from '@/modules/chat/infrastructure/dao/ChatBlock.dao.test';
import { CachedChatBlockRepository } from '@/modules/chat/infrastructure/repository/CachedChatBlock.repository';
import { ChatBlockRepository } from '@/modules/chat/infrastructure/repository/ChatBlock.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

// The database double compares with the real time.
const START = Date.now();

function setup() {
  let now = START;
  const clock = () => now;
  const client = KeyValueClientTest.create(clock);
  const store = new KeyValueStore(client, client.duplicate());
  const inner = new ChatBlockRepository(new ChatBlockDaoTest());
  let innerFinds = 0;
  const counted = Object.assign(Object.create(inner) as ChatBlockRepository, {
    find: (channelId: ChannelId, userId: UserId) => {
      innerFinds += 1;
      return inner.find(channelId, userId);
    }
  });
  const cached = (repository = counted) => new CachedChatBlockRepository(repository, store, () => new Date(now));
  return {
    advance: (ms: number) => {
      now += ms;
    },
    cached,
    inner,
    innerFinds: () => innerFinds,
    repository: cached(),
    store
  };
}

function block(seconds: number, channelId = new ChannelId(), userId = new UserId()) {
  return new ChatBlock(channelId, userId, new UserId(), new Date(START + seconds * 1000), new Date(START));
}

describe('CachedChatBlockRepository', () => {
  it('asks the database once and then answers from the cache', async () => {
    const { innerFinds, repository } = setup();
    const channelId = new ChannelId();
    const userId = new UserId();

    expect(await repository.find(channelId, userId)).toBeNull();
    expect(await repository.find(channelId, userId)).toBeNull();
    expect(innerFinds()).toBe(1);
  });

  it('returns a saved block at once, also to another instance', async () => {
    const { cached, innerFinds, repository } = setup();
    const saved = block(600);
    await repository.find(saved.channelId, saved.userId);

    await repository.save(saved);

    expect(await cached().find(saved.channelId, saved.userId)).toEqual(saved);
    expect(innerFinds()).toBe(1);
  });

  it('forgets a block as soon as it is removed', async () => {
    const { innerFinds, repository } = setup();
    const saved = block(600);
    await repository.save(saved);

    expect(await repository.remove(saved.channelId, saved.userId)).toBe(true);

    expect(await repository.find(saved.channelId, saved.userId)).toBeNull();
    expect(innerFinds()).toBe(0);
  });

  it('stops returning a block when it expires, though its key lives up to a second longer', async () => {
    const { advance, innerFinds, repository } = setup();
    const saved = block(9.5);
    await repository.save(saved);

    advance(9_499);
    expect(await repository.find(saved.channelId, saved.userId)).toEqual(saved);
    advance(1);
    expect(await repository.find(saved.channelId, saved.userId)).toBeNull();
    expect(innerFinds()).toBe(0);
  });

  it('asks the database again after a minute', async () => {
    const { advance, innerFinds, repository } = setup();
    const channelId = new ChannelId();
    const userId = new UserId();
    await repository.find(channelId, userId);

    advance(60_000);
    await repository.find(channelId, userId);

    expect(innerFinds()).toBe(2);
  });

  it('keeps a block saved while an older answer was being read', async () => {
    const { inner, repository, store } = setup();
    const saved = block(600);
    // The read finds no block, then the block is saved before the read writes its answer to the cache.
    const slow = new CachedChatBlockRepository(
      Object.assign(Object.create(inner) as ChatBlockRepository, {
        find: async () => {
          await repository.save(saved);
          return null;
        }
      }),
      store,
      () => new Date(START)
    );

    expect(await slow.find(saved.channelId, saved.userId)).toBeNull();
    expect(await repository.find(saved.channelId, saved.userId)).toEqual(saved);
  });

  it('asks the database when the cached value is not valid JSON or not a block', async () => {
    const { inner, innerFinds, repository, store } = setup();
    const saved = block(600);
    await inner.save(saved);
    const key = `chat:block:${saved.channelId.value}:${saved.userId.value}`;
    const errors = console.error;
    console.error = () => {};
    try {
      for (const value of ['{not json', '{"expiresAt":"tomorrow"}']) {
        await store.set(key, value, 60);
        expect(await repository.find(saved.channelId, saved.userId)).toEqual(saved);
      }
    } finally {
      console.error = errors;
    }
    expect(innerFinds()).toBe(2);
  });

  it('uses the database when the cache is unavailable', async () => {
    const { inner } = setup();
    const saved = block(600);
    const broken = {
      get: () => Promise.reject(new Error('down')),
      set: () => Promise.reject(new Error('down')),
      setIfAbsent: () => Promise.reject(new Error('down'))
    };
    const repository = new CachedChatBlockRepository(inner, broken, () => new Date(START));
    const errors = console.error;
    console.error = () => {};
    try {
      await repository.save(saved);
      expect(await repository.find(saved.channelId, saved.userId)).toEqual(saved);
    } finally {
      console.error = errors;
    }
  });
});
