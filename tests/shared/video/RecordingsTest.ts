import { type FoundRecording, type IRecordings } from '@/shared/video/IRecordings';

export class RecordingsTest implements IRecordings {
  found: FoundRecording | 'failed' | null = null;

  readonly retentionDays = 30;

  readonly deleted: string[] = [];

  async delete(key: string) {
    this.deleted.push(key);
  }

  async find() {
    return this.found;
  }

  getUrl(key: string) {
    return `https://recordings.example/${key}`;
  }
}
