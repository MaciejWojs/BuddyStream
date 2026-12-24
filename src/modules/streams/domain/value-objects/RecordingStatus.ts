import { StreamError } from '../errors/StreamErrors';

export const recordingStatuses = ['processing', 'ready', 'failed'] as const;

export type RecordingStatusValue = (typeof recordingStatuses)[number];

export class RecordingStatus {
  static readonly PROCESSING = new RecordingStatus('processing');

  static readonly READY = new RecordingStatus('ready');

  static readonly FAILED = new RecordingStatus('failed');

  static readonly ALL = [RecordingStatus.PROCESSING, RecordingStatus.READY, RecordingStatus.FAILED];

  private constructor(readonly value: RecordingStatusValue) {}

  static from(value: string) {
    const status = RecordingStatus.ALL.find((known) => known.value === value);
    if (!status) {
      throw new StreamError('stream.recording_status.invalid');
    }
    return status;
  }
}
