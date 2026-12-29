export type VideoChannel = {
  arn: string;
  ingestEndpoint: string;
  playbackUrl: string;
  streamKey: string;
};

export type VideoSession = {
  channelArn: string;
  id: string;
  startedAt: Date;
};

export interface ILiveVideo {
  createChannel(name: string): Promise<VideoChannel>;
  deleteChannel(arn: string): Promise<void>;
  /** The sessions of all channels that receive video now. */
  findLiveSessions(): Promise<VideoSession[]>;
  /** Disconnects whoever broadcasts now, because the old key may have leaked. Safe to repeat after a failure. */
  replaceStreamKey(channelArn: string): Promise<string>;
  /** Disconnects the broadcasting program. It can connect again, because the key still works. */
  stopStream(channelArn: string): Promise<void>;
}
