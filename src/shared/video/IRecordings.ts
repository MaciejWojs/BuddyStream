export type FoundRecording = { durationMs: number; key: string };

/** What IVS records by itself. */
export interface IRecordings {
  /** After this many days the storage deletes a recording. */
  readonly retentionDays: number;
  /** Deletes all files of the recording. */
  delete(key: string): Promise<void>;
  /**
   * The recording of the broadcast that started then, without the part from before `publishedAt`. A broadcast that
   * never was public is whole. `null` until IVS finishes it.
   */
  find(channelArn: string, startedAt: Date, publishedAt: Date | null): Promise<FoundRecording | 'failed' | null>;
  /** HLS address for the player. */
  getUrl(key: string): string;
}
