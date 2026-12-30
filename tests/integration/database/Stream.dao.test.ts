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
    'recognises an IVS session that some stream has already been',
    rolledBack(async (db) => {
      const streams = new StreamDao(db);
      await saveLive(db, 'ada', { ended_at: new Date(), ivs_stream_id: 'st-1', status: 'ended' });

      expect(await streams.hasIvsStream('st-1')).toBe(true);
      expect(await streams.hasIvsStream('st-2')).toBe(false);
    })
  );
});
