import { describe, expect, it } from 'bun:test';

import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';
import { liveMessage } from './fixtures';

const viewer = account('cleo', 'cleo@example.com').userId;

describe('ReactToStream', () => {
  it('counts one reaction per user, which can be changed and taken back', async () => {
    const { author, reactToStream, stream } = await liveMessage();
    await reactToStream.execute(author.userId, stream.id, 'like');

    expect(await reactToStream.execute(viewer, stream.id, 'like')).toEqual({ dislikes: 0, likes: 2, own: 'like' });
    expect(await reactToStream.execute(viewer, stream.id, 'like')).toEqual({ dislikes: 0, likes: 2, own: 'like' });
    expect(await reactToStream.execute(viewer, stream.id, 'dislike')).toEqual({
      dislikes: 1,
      likes: 1,
      own: 'dislike'
    });
    expect(await reactToStream.execute(viewer, stream.id, null)).toEqual({ dislikes: 0, likes: 1, own: null });
  });

  it('gives the counts to a user who joins', async () => {
    const { author, joinChat, reactToStream, stream } = await liveMessage();
    await reactToStream.execute(author.userId, stream.id, 'dislike');

    const joined = await joinChat.execute(stream.id, viewer, async () => {});

    expect(joined.reactions).toEqual({ dislikes: 1, likes: 0, own: null });
  });

  it('rejects a stream that is missing or not live', async () => {
    const { createChannel, createStream, reactToStream } = appTest();
    const channel = await createChannel.execute(viewer);
    const waiting = await createStream.execute(
      viewer,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );

    await expect(reactToStream.execute(viewer, waiting.id, 'like')).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_live' })
    );
    await expect(reactToStream.execute(viewer, new StreamId(), 'like')).rejects.toEqual(
      expect.objectContaining({ code: 'chat.stream.not_found' })
    );
  });
});
