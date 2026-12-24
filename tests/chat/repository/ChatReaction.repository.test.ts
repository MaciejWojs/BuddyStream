import { describe, expect, it } from 'bun:test';

import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { ChatReactionRepository } from '@/modules/chat/infrastructure/repository/ChatReaction.repository';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { KeyValueClientTest } from '../../infrastructure/key-value/KeyValueClientTest';

const HOUR = 60 * 60 * 1000;

describe('ChatReactionRepository', () => {
  it('shares the reactions between instances and forgets them a day after the last one', async () => {
    let now = 0;
    const client = KeyValueClientTest.create(() => now);
    const open = () => new ChatReactionRepository(new KeyValueStore(client.duplicate(), client.duplicate()));
    const [first, second] = [open(), open()];
    const [ada, bob, streamId] = [new UserId(), new UserId(), new StreamId()];

    await first.save(streamId, ada, 'like');
    now = 23 * HOUR;
    await second.save(streamId, bob, 'dislike');
    now = 46 * HOUR;
    expect(await first.summarize(streamId, ada)).toEqual({ dislikes: 1, likes: 1, own: 'like' });
    expect(await first.summarize(new StreamId(), ada)).toEqual({ dislikes: 0, likes: 0, own: null });

    now = 47 * HOUR;
    expect(await first.summarize(streamId, ada)).toEqual({ dislikes: 0, likes: 0, own: null });
  });
});
