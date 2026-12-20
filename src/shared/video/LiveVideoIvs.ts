import { CreateChannelCommand, DeleteChannelCommand, type IvsClient, paginateListStreams } from '@aws-sdk/client-ivs';

import { type ILiveVideo, type VideoSession } from './ILiveVideo';

const MAX_PAGE_SIZE = 100;

export class LiveVideoIvs implements ILiveVideo {
  constructor(private readonly client: IvsClient) {}

  async createChannel(name: string) {
    const { channel, streamKey } = await this.client.send(
      new CreateChannelCommand({ latencyMode: 'LOW', name, tags: { app: 'buddystream' }, type: 'BASIC' })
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
}
