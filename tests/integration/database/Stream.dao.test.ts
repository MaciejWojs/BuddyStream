import { describe, expect, it } from 'bun:test';

import { StreamDao } from '@/modules/streams/infrastructure/dao/Stream.dao';

import { saveChannel, saveLive, saveStream, saveUser } from './fixtures';
import { rolledBack } from './postgres';

describe('StreamDao', () => {
  it(
    'allows one active stream in a channel, and a new one after it has ended',
    rolledBack(async (db) => {
      const streams = new StreamDao(db);
      const { channel, stream } = await saveLive(db, 'ada');

      expect(await streams.create({ channel_id: channel.id })).toBeNull();
      await streams.change(stream.id, (current) => ({ ...current, ended_at: new Date(), status: 'ended' }));
      const next = await streams.create({ channel_id: channel.id });

      expect(next?.status).toBe('ready');
      expect(await streams.findActiveByChannelId(channel.id)).toEqual(next);
    })
  );

  it(
    'deletes a stream only before it starts',
    rolledBack(async (db) => {
      const streams = new StreamDao(db);
      const { stream: live } = await saveLive(db, 'ada');
      const owner = await saveUser(db, 'bob');
      const channel = await saveChannel(db, owner.id);
      const ready = await saveStream(db, channel.id);

      expect(await streams.deleteReady(live.id)).toBe(false);
      expect(await streams.deleteReady(ready.id)).toBe(true);
      expect(await streams.findActive()).toEqual([live]);
    })
  );

  it(
    'finds the last ended stream of a channel',
    rolledBack(async (db) => {
      const streams = new StreamDao(db);
      const { channel } = await saveLive(db, 'ada');
      expect(await streams.findLastEnded(channel.id)).toBeNull();
      const ended = (day: number) =>
        saveStream(db, channel.id, { ended_at: new Date(Date.UTC(2026, 11, day)), status: 'ended' });
      const last = await ended(2);
      await ended(1);

      expect(await streams.findLastEnded(channel.id)).toEqual(last);
    })
  );
});
