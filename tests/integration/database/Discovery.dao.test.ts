import { describe, expect, it } from 'bun:test';

import { DiscoveryDao } from '@/modules/discovery/infrastructure/dao/Discovery.dao';

import { follow, saveChannel, saveLive, saveStream, saveUser } from './fixtures';
import { rolledBack } from './postgres';

describe('DiscoveryDao', () => {
  it(
    'finds Polish letters in any case, although the locale is C',
    rolledBack(async (db) => {
      await saveLive(db, 'ada', { title: 'Łódź nocą' });

      const found = await new DiscoveryDao(db).searchLive('łÓDŹ');

      expect(found.map(({ title }) => title)).toEqual(['Łódź nocą']);
    })
  );

  it(
    'takes % and _ in a search literally',
    rolledBack(async (db) => {
      const discovery = new DiscoveryDao(db);
      await saveLive(db, 'ada', { title: '100% kawy' });
      await saveLive(db, 'bob', { title: '1000 kaw' });

      const percent = await discovery.searchLive('100%');
      const underscore = await discovery.searchLive('100_');

      expect(percent.map(({ title }) => title)).toEqual(['100% kawy']);
      expect(underscore).toEqual([]);
    })
  );

  it(
    'shows only live and public streams, with the followers of their owner',
    rolledBack(async (db) => {
      const discovery = new DiscoveryDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      await saveLive(db, 'eve', { published_at: null });
      const waiting = await saveUser(db, 'bob');
      const channel = await saveChannel(db, waiting.id);
      await saveStream(db, channel.id);
      await follow(db, waiting.id, owner.id);

      const live = await discovery.findLive();

      expect(live).toHaveLength(1);
      expect(live[0]).toMatchObject({ followers: 1, id: stream.id, owner: { username: 'ada' } });
      expect(await discovery.findLiveByOwner(waiting.id)).toBeNull();
    })
  );

  it(
    'orders the channels it found by followers, then by name',
    rolledBack(async (db) => {
      const second = await saveUser(db, 'kawa_b');
      const first = await saveUser(db, 'kawa_a');
      const popular = await saveUser(db, 'kawa_c');
      for (const { id } of [second, first, popular]) {
        await saveChannel(db, id);
      }
      await saveUser(db, 'kawa_without_channel');
      await follow(db, first.id, popular.id);

      const found = await new DiscoveryDao(db).searchChannels('KAWA', 10);

      expect(found.map(({ followers, owner }) => [owner.username, followers])).toEqual([
        ['kawa_c', 1],
        ['kawa_a', 0],
        ['kawa_b', 0]
      ]);
    })
  );

  it(
    'lists the recordings that are ready and not too old, the newest first',
    rolledBack(async (db) => {
      const discovery = new DiscoveryDao(db);
      const { channel, owner } = await saveLive(db, 'ada');
      const since = new Date(Date.UTC(2026, 11, 5));
      const recording = (
        title: string,
        day: number,
        recording_status: 'processing' | 'ready',
        recording_published_at: Date | null = since
      ) =>
        saveStream(db, channel.id, {
          published_at: new Date(Date.UTC(2026, 11, day)),
          recording_published_at,
          recording_status,
          started_at: new Date(Date.UTC(2026, 11, day)),
          status: 'ended',
          title
        });
      const old = await recording('old', 1, 'ready');
      await recording('older', 10, 'ready');
      await recording('newer', 11, 'ready');
      await recording('not ready', 12, 'processing');
      const hidden = await recording('private', 13, 'ready', null);

      const list = await discovery.findRecordings({ limit: 10, ownerId: owner.id, since });

      expect(list.map(({ title }) => title)).toEqual(['newer', 'older']);
      expect(await discovery.findRecording(old.id, since)).toBeNull();
      expect(await discovery.findRecording(hidden.id, since)).toBeNull();
      expect(await discovery.findRecording(hidden.id, since, channel.id)).toBeNull();
      expect(await discovery.findRecording(hidden.id, since, owner.id)).not.toBeNull();
      const own = await discovery.findOwnRecordings(owner.id, since);
      expect(own.map(({ title }) => title)).toEqual(['private', 'not ready', 'newer', 'older']);
    })
  );

  it(
    'takes the start of the signal for a recording of a stream that never was public',
    rolledBack(async (db) => {
      const started_at = new Date(Date.UTC(2026, 11, 13));
      const { owner } = await saveLive(db, 'ada', {
        published_at: null,
        recording_status: 'ready',
        started_at,
        status: 'ended'
      });

      const [own] = await new DiscoveryDao(db).findOwnRecordings(owner.id, new Date(0));

      expect(own?.startedAt).toEqual(started_at);
    })
  );
});
