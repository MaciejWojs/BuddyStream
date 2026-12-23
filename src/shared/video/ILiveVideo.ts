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
}
