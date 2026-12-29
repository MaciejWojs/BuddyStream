import { type ILiveVideo, type VideoSession } from '@/shared/video/ILiveVideo';

export class LiveVideoTest implements ILiveVideo {
  readonly channels = new Map<string, { name: string; streamKey: string }>();

  sessions: VideoSession[] = [];

  async createChannel(name: string) {
    const arn = `arn:aws:ivs:eu-central-1:123456789012:channel/${name}`;
    const streamKey = `sk_eu-central-1_${name}`;
    this.channels.set(arn, { name, streamKey });
    return {
      arn,
      ingestEndpoint: 'a1b2c3.global-contribute.live-video.net',
      playbackUrl: `https://a1b2c3.eu-central-1.playback.live-video.net/${name}.m3u8`,
      streamKey
    };
  }

  async deleteChannel(arn: string) {
    this.channels.delete(arn);
  }

  async findLiveSessions() {
    return this.sessions;
  }

  async replaceStreamKey(channelArn: string) {
    const channel = this.channels.get(channelArn);
    if (!channel) {
      throw new Error('no such channel');
    }
    channel.streamKey = `${channel.streamKey}_new`;
    await this.stopStream(channelArn);
    return channel.streamKey;
  }

  async stopStream(channelArn: string) {
    this.sessions = this.sessions.filter((session) => session.channelArn !== channelArn);
  }
}
