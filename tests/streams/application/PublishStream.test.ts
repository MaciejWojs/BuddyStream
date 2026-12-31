import { describe, expect, it } from 'bun:test';

import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { openStreaming, statusCode, userId } from '../../api/streamingClient';
import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

async function setup() {
  const context = appTest();
  const { createChannel, createStream, events, markStreamLive, users } = context;
  const owner = account('ada', 'ada@example.com');
  await users.save(owner);
  const channel = await createChannel.execute(owner.userId);
  const [title, description] = [new StreamTitle('Wieczór'), new StreamDescription('Rozmowa')];
  const stream = await createStream.execute(owner.userId, channel.id, title, description);
  const announced: string[] = [];
  events.on('stream.started', ({ streamId }) => {
    announced.push(streamId.value);
  });
  const { accessToken, client, cookie } = openStreaming();
  const as = async (id = owner.userId.value) => cookie(await accessToken(id));
  return {
    ...context,
    announced,
    live: async () => (await client.api.v1.streams.$get()).json(),
    own: async () => (await client.api.v1.users.me.channel.$get(await as())).json(),
    playbackUrl: channel.ivs!.playbackUrl.value,
    publish: async (id?: string) =>
      client.api.v1.streams[':streamId'].publish.$post({ ...(await as(id)), param: { streamId: stream.id.value } }),
    setPublishing: async (id?: string) =>
      statusCode(
        await client.api.v1.users.me.channel.publishing.$put({
          ...(await as(id)),
          json: { recordings: true, streams: false }
        })
      ),
    receiveVideo: () => markStreamLive.execute(stream.id, new Date(), new IvsStreamId('st-1')),
    stream
  };
}

describe('POST /streams/{streamId}/publish', () => {
  it('hides a live stream from everybody but the owner until then', async () => {
    const { announced, live, own, playbackUrl, publish, receiveVideo, stream } = await setup();
    expect(await own()).toMatchObject({ stream: { playbackUrl: null, publishedAt: null, status: 'ready' } });

    await receiveVideo();
    expect(await live()).toEqual([]);
    expect(await own()).toMatchObject({
      stream: { playbackUrl, privateUntil: expect.any(String), publishedAt: null, status: 'live' }
    });

    expect(statusCode(await publish())).toBe(204);
    expect(await live()).toMatchObject([{ id: stream.id.value }]);
    expect(await own()).toMatchObject({ stream: { playbackUrl, privateUntil: null, publishedAt: expect.any(String) } });
    expect(announced).toEqual([stream.id.value]);
  });

  it('announces the stream once when the owner clicks twice', async () => {
    const { announced, publish, receiveVideo } = await setup();
    await receiveVideo();

    const statuses = [statusCode(await publish()), statusCode(await publish())];

    expect(statuses).toEqual([204, 409]);
    expect(announced).toHaveLength(1);
  });

  it('remembers what the owner publishes at once', async () => {
    const { own, setPublishing } = await setup();
    expect(await own()).toMatchObject({ publishing: { recordings: false, streams: false } });

    expect(await setPublishing()).toBe(204);
    expect(await own()).toMatchObject({ publishing: { recordings: true, streams: false }, updatedAt: null });
    expect(await setPublishing(userId())).toBe(404);
  });

  it('refuses before the video arrives', async () => {
    const { publish } = await setup();

    expect(statusCode(await publish())).toBe(409);
  });

  it('refuses everybody but the owner', async () => {
    const { publish, receiveVideo, stream, streams } = await setup();
    await receiveVideo();

    expect(statusCode(await publish(userId()))).toBe(404);
    expect((await streams.findById(stream.id))?.isPublic).toBe(false);
  });
});
