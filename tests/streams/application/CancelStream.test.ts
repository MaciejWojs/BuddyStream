import { describe, expect, it } from 'bun:test';

import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

async function prepared() {
  const context = appTest();
  const channel = await context.createChannel.execute(new UserId());
  const create = () =>
    context.createStream.execute(
      channel.ownerId,
      channel.id,
      new StreamTitle('Wieczór'),
      new StreamDescription('Rozmowa')
    );
  return { ...context, create, ownerId: channel.ownerId, stream: await create() };
}

describe('CancelStream', () => {
  it('deletes the stream and makes room for another', async () => {
    const { cancelStream, create, ownerId, stream, streams } = await prepared();

    await cancelStream.execute(ownerId, stream.id);

    expect(await streams.findById(stream.id)).toBeNull();
    expect((await create()).status.value).toBe('ready');
  });

  it('keeps a stream that has started', async () => {
    const { cancelStream, ownerId, stream, streams } = await prepared();
    await streams.change(stream.id, (current) => current.markLive(new Date(), new IvsStreamId('st-1')));

    await expect(cancelStream.execute(ownerId, stream.id)).rejects.toEqual(
      expect.objectContaining({ code: 'stream.already_started' })
    );
    expect((await streams.findById(stream.id))?.status.value).toBe('live');
  });

  it('keeps a stream of someone else', async () => {
    const { cancelStream, stream, streams } = await prepared();

    await expect(cancelStream.execute(new UserId(), stream.id)).rejects.toEqual(
      expect.objectContaining({ code: 'stream.channel.not_found' })
    );
    expect(await streams.findById(stream.id)).not.toBeNull();
  });
});
