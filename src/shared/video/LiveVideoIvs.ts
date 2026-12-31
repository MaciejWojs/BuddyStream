import {
  ChannelNotBroadcasting,
  CreateChannelCommand,
  CreateStreamKeyCommand,
  DeleteChannelCommand,
  DeleteStreamKeyCommand,
  type IvsClient,
  ListStreamKeysCommand,
  paginateListStreams,
  StopStreamCommand
} from '@aws-sdk/client-ivs';

import { type ILiveVideo, type VideoSession } from './ILiveVideo';

const MAX_PAGE_SIZE = 100;

export class LiveVideoIvs implements ILiveVideo {
  constructor(
    private readonly client: IvsClient,
    /** Without it IVS does not record. */
    private readonly recordingConfigurationArn?: string
  ) {}

  async createChannel(name: string) {
    const { channel, streamKey } = await this.client.send(
      new CreateChannelCommand({
        latencyMode: 'LOW',
        name,
        recordingConfigurationArn: this.recordingConfigurationArn,
        tags: { app: 'buddystream' },
        type: 'BASIC'
      })
    );
    if (!channel?.arn || !channel.ingestEndpoint || !channel.playbackUrl || !streamKey?.value) {
      throw new Error('IVS returned an incomplete channel');
    }
    return {
      arn: channel.arn,
      ingestEndpoint: channel.ingestEndpoint,
      playbackUrl: channel.playbackUrl,
      streamKey: streamKey.value
    };
  }

  async deleteChannel(arn: string) {
    await this.client.send(new DeleteChannelCommand({ arn }));
  }

  async findLiveSessions() {
    const sessions: VideoSession[] = [];
    for await (const page of paginateListStreams({ client: this.client, pageSize: MAX_PAGE_SIZE }, {})) {
      for (const { channelArn, startTime, state, streamId } of page.streams ?? []) {
        if (state === 'LIVE' && channelArn && startTime && streamId) {
          sessions.push({ channelArn, id: streamId, startedAt: startTime });
        }
      }
    }
    return sessions;
  }

  async replaceStreamKey(channelArn: string) {
    // IVS allows one key per channel. There is none if an earlier attempt failed halfway.
    const { streamKeys } = await this.client.send(new ListStreamKeysCommand({ channelArn }));
    for (const { arn } of streamKeys ?? []) {
      await this.client.send(new DeleteStreamKeyCommand({ arn }));
    }
    // Only now, because OBS reconnects as long as the key works.
    await this.stopStream(channelArn);

    const { streamKey } = await this.client.send(new CreateStreamKeyCommand({ channelArn }));
    if (!streamKey?.value) {
      throw new Error('IVS returned no stream key');
    }
    return streamKey.value;
  }

  private async stopStream(channelArn: string) {
    try {
      await this.client.send(new StopStreamCommand({ channelArn }));
    } catch (error) {
      if (!(error instanceof ChannelNotBroadcasting)) {
        throw error;
      }
    }
  }
}
