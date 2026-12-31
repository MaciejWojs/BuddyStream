export type FoundRecording = { durationMs: number; key: string };

/** What IVS records by itself. */
export interface IRecordings {
  /** After this many days the storage deletes a recording. */
  readonly retentionDays: number;
  /** The public part of the recording of the broadcast that started then. `null` until IVS finishes it. */
  find(channelArn: string, startedAt: Date, publishedAt: Date): Promise<FoundRecording | 'failed' | null>;
  /** HLS address for the player. */
  getUrl(key: string): string;
}
