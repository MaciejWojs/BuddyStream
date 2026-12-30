import { describe, expect, it } from 'bun:test';

import { streamOutgoingEvents } from '@/modules/streams/api/stream.events';
import { broadcastStreams, type StreamRooms } from '@/modules/streams/api/streamBroadcast';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { liveMessage } from '../../chat/application/fixtures';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
const title = new StreamTitle('Noc w lesie');
const description = new StreamDescription('Słuchamy sów');

function listen() {
  const heard: [room: string, event: string, data: unknown][] = [];
  const rooms: StreamRooms = {
    emitToRoom(room, event, data) {
      expect(streamOutgoingEvents[event].safeParse(data).success).toBe(true);
      heard.push([room, event, data]);
    }
  };
  broadcastStreams(appTest().events, { send() {} }, rooms);
  return heard;
}

describe('ChangeStreamDetails', () => {
  it('changes a live stream and tells its viewers, also about a new thumbnail', async () => {
    const { changeStreamDetails, changeThumbnail, owner, stream, streams } = await liveMessage();
    const heard = listen();

    const changed = await changeStreamDetails.execute(owner.userId, stream.id, title, description);
    await changeThumbnail.execute(owner.userId, stream.id, new Blob([PNG]));
    await appTest().finishImages();

    expect(changed.status.value).toBe('live');
    const { thumbnailKey, thumbnailPlaceholder, title: saved } = (await streams.findById(stream.id))!;
    expect(saved.value).toBe('Noc w lesie');
    const room = streamRoom(stream.id.value);
    const details = { description: 'Słuchamy sów', streamId: stream.id.value, title: 'Noc w lesie' };
    expect(heard).toEqual([
      [room, 'stream.changed', { ...details, thumbnail_key: null, thumbnail_placeholder: null }],
      [
        room,
        'stream.changed',
        { ...details, thumbnail_key: thumbnailKey!.value, thumbnail_placeholder: thumbnailPlaceholder }
      ]
    ]);
  });

  it('refuses somebody else and a missing stream, and tells nobody', async () => {
    const { author, changeStreamDetails, stream, streams } = await liveMessage();
    const heard = listen();

    await expect(changeStreamDetails.execute(author.userId, stream.id, title, description)).rejects.toEqual(
      expect.objectContaining({ code: 'stream.channel.not_found' })
    );
    await expect(changeStreamDetails.execute(new UserId(), new StreamId(), title, description)).rejects.toEqual(
      expect.objectContaining({ code: 'stream.not_found' })
    );

    expect((await streams.findById(stream.id))?.title.value).toBe('Wieczór');
    expect(heard).toEqual([]);
  });
});
