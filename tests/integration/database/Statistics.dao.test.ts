import { describe, expect, it } from 'bun:test';

import { StatisticsDao } from '@/modules/statistics/infrastructure/dao/Statistics.dao';

import { saveLive, saveMessage, saveStream, saveUser } from './fixtures';
import { rolledBack } from './postgres';

describe('StatisticsDao', () => {
  it(
    'counts the messages of everybody, but the owner is not a chatter',
    rolledBack(async (db) => {
      const statistics = new StatisticsDao(db);
      const { owner, stream } = await saveLive(db, 'ada');
      const [bob, eve] = [await saveUser(db, 'bob'), await saveUser(db, 'eve')];
      for (const { id } of [owner, bob, eve, eve]) {
        await saveMessage(db, stream.id, id);
      }
      await saveMessage(db, stream.id, bob.id, { deleted_at: new Date() });

      expect(await statistics.countChat(stream.id, owner.id)).toEqual({ chatters: 2, messages: 4 });
      const top = await statistics.findTopChatters(stream.id, owner.id, 5);
      expect(top.map(({ messages, user }) => [user.username, messages])).toEqual([
        ['eve', 2],
        ['bob', 1]
      ]);
    })
  );

  it(
    'counts messages by the minute',
    rolledBack(async (db) => {
      const { owner, stream } = await saveLive(db, 'ada');
      const at = (time: string) => new Date(`2026-12-01T${time}Z`);
      for (const time of ['11:59:59', '12:00:00', '12:00:59', '12:01:00']) {
        await saveMessage(db, stream.id, owner.id, { created_at: at(time) });
      }

      const minutes = await new StatisticsDao(db).countMessagesByMinute(stream.id, at('12:00:00'));

      expect(minutes.sort((a, b) => a.minute - b.minute)).toEqual([
        { messages: 2, minute: at('12:00:00').getTime() },
        { messages: 1, minute: at('12:01:00').getTime() }
      ]);
    })
  );

  it(
    'puts a stream from the night of the first in the month of the Polish clock',
    rolledBack(async (db) => {
      const { channel } = await saveLive(db, 'ada');
      const ended = (start: string, end: string) =>
        saveStream(db, channel.id, { ended_at: new Date(end), published_at: new Date(start), status: 'ended' });
      await ended('2026-11-30T23:30:00Z', '2026-12-01T00:30:00Z');
      await ended('2026-12-05T12:00:00Z', '2026-12-05T15:00:00Z');
      await ended('2026-11-30T22:30:00Z', '2026-11-30T22:40:00Z');

      await saveStream(db, channel.id, { ended_at: new Date(), started_at: new Date(), status: 'ended' });

      const months = await new StatisticsDao(db).findMonths(channel.id, 12);

      expect(months).toEqual([
        { averageMs: 2 * 60 * 60_000, month: '2026-12', streams: 2 },
        { averageMs: 10 * 60_000, month: '2026-11', streams: 1 }
      ]);
    })
  );
});
