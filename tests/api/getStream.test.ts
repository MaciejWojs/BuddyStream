import { describe, expect, it } from 'bun:test';

import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { appTest } from '../appTestContext';
import { account } from '../authorization/application/fixtures';
import { openStreaming, statusCode, userId } from './streamingClient';

const startedAt = new Date('2026-01-01T10:00:00.000Z');

async function setup() {
  const { createChannel, createStream, goLive, markStreamLive, streams, users } = appTest();
  const owner = account('ada', 'ada@example.com');
  await users.save(owner);
  const channel = await createChannel.execute(owner.userId);
  const stream = await createStream.execute(
    owner.userId,
    channel.id,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa')
  );
  const { client } = openStreaming();
  return {
    channel,
    end: () => streams.change(stream.id, (current) => current.markEnded(new Date('2026-01-01T11:00:00.000Z'))),
    find: async () => client.api.v1.streams[':streamId'].$get({ param: { streamId: stream.id.value } }),
    get: async () => {
      const response = await client.api.v1.streams[':streamId'].$get({ param: { streamId: stream.id.value } });
      if (response.status !== 200) {
        throw new Error('stream was not found');
      }
      return response.json();
    },
    goLive: () => goLive(stream.id, startedAt),
    owner,
    receiveVideo: () => markStreamLive.execute(stream.id, startedAt, new IvsStreamId('st-1'))
  };
}

describe('GET /streams/{streamId}', () => {
  it('gives a live stream with its owner and the playback address, without signing in', async () => {
    const { channel, get, goLive, owner } = await setup();
    await goLive();

    expect(await get()).toMatchObject({
      endedAt: null,
      followers: 0,
      owner: { avatar_key: null, avatar_placeholder: null, id: owner.userId.value, username: 'ada' },
      playbackUrl: channel.ivs?.playbackUrl.value,
      startedAt: startedAt.toISOString(),
      status: 'live',
      title: 'Wieczór',
      viewers: 0
    });
  });

  it('answers 404 until the owner makes the stream public, also after its end', async () => {
    const { end, find, receiveVideo } = await setup();
    expect(statusCode(await find())).toBe(404);

    await receiveVideo();
    expect(statusCode(await find())).toBe(404);

    await end();
    expect(statusCode(await find())).toBe(404);
  });

  it('keeps the playback address back after the end', async () => {
    const { end, get, goLive } = await setup();
    await goLive();
    await end();
    expect(await get()).toMatchObject({ endedAt: '2026-01-01T11:00:00.000Z', playbackUrl: null, status: 'ended' });
  });

  it('never shows the key, the ARN or the e-mail', async () => {
    const { channel, get, goLive } = await setup();
    await goLive();

    const body = JSON.stringify(await get());

    expect(body).not.toContain(channel.ivs?.arn.value ?? 'missing');
    expect(body).not.toContain(channel.ivs?.encryptedStreamKey.value ?? 'missing');
    expect(body).not.toContain('ada@example.com');
  });

  it('answers 404 for a missing stream', async () => {
    const response = await openStreaming().client.api.v1.streams[':streamId'].$get({ param: { streamId: userId() } });

    expect(response.status).toBe(404);
  });
});
