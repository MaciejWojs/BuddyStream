import { describe, expect, it, spyOn } from 'bun:test';

import { ChannelNotBroadcasting, IvsClient } from '@aws-sdk/client-ivs';

import { LiveVideoIvs } from '@/shared/video/LiveVideoIvs';

const startTime = new Date('2026-01-01T00:00:00.000Z');

function ivs(...answers: object[]) {
  const client = new IvsClient({ region: 'eu-central-1' });
  const send = spyOn(client, 'send');
  for (const answer of answers) {
    send.mockImplementationOnce(async () => answer);
  }
  return { send, video: new LiveVideoIvs(client, 'recording-arn') };
}

describe('LiveVideoIvs', () => {
  it('creates the cheapest channel and returns its key', async () => {
    const created = { arn: 'arn', ingestEndpoint: 'ingest', playbackUrl: 'playback' };
    const { send, video } = ivs({ channel: created, streamKey: { value: 'sk_1' } });

    expect(await video.createChannel('name')).toEqual({ ...created, streamKey: 'sk_1' });
    expect(send.mock.calls[0]?.[0].input).toMatchObject({
      latencyMode: 'LOW',
      name: 'name',
      recordingConfigurationArn: 'recording-arn',
      type: 'BASIC'
    });
  });

  it('rejects a channel without a key', async () => {
    const { video } = ivs({ channel: { arn: 'arn', ingestEndpoint: 'ingest', playbackUrl: 'playback' } });

    await expect(video.createChannel('name')).rejects.toThrow('IVS returned an incomplete channel');
  });

  it('reads every page and leaves out what is not live', async () => {
    const { video } = ivs(
      {
        nextToken: 'next',
        streams: [
          { channelArn: 'first', startTime, state: 'LIVE', streamId: 'st-1' },
          { channelArn: 'second', startTime, state: 'OFFLINE', streamId: 'st-2' }
        ]
      },
      { streams: [{ channelArn: 'third', startTime, state: 'LIVE', streamId: 'st-3' }] }
    );

    expect(await video.findLiveSessions()).toEqual([
      { channelArn: 'first', id: 'st-1', startedAt: startTime },
      { channelArn: 'third', id: 'st-3', startedAt: startTime }
    ]);
  });

  it('revokes the old key before it disconnects the broadcaster', async () => {
    const { send, video } = ivs({ streamKeys: [{ arn: 'old' }] }, {}, {}, { streamKey: { value: 'sk_2' } });

    expect(await video.replaceStreamKey('channel')).toBe('sk_2');
    expect(send.mock.calls.map(([command]) => command.constructor.name)).toEqual([
      'ListStreamKeysCommand',
      'DeleteStreamKeyCommand',
      'StopStreamCommand',
      'CreateStreamKeyCommand'
    ]);
  });

  it('replaces the key of a channel that nobody broadcasts on and that lost its key', async () => {
    const { send, video } = ivs({ streamKeys: [] });
    send.mockImplementationOnce(async () => {
      throw new ChannelNotBroadcasting({ $metadata: {}, message: 'offline' });
    });
    send.mockImplementationOnce(async () => ({ streamKey: { value: 'sk_2' } }));

    expect(await video.replaceStreamKey('channel')).toBe('sk_2');
  });
});
