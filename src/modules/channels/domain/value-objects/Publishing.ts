/** What everybody sees at once, without the owner having to publish it. */
export type Publishing = {
  /** Only of the streams that were public. */
  readonly recordings: boolean;
  readonly streams: boolean;
};
