import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

/** Every instance knows only its own viewers, so it has to report them again and again. */
export interface IViewerCountRepository {
  count(streamId: StreamId): Promise<number>;
  /** Viewers in each minute, by the time it starts at. */
  findByMinute(streamId: StreamId): Promise<Map<number, number>>;
  report(streamId: StreamId, instanceId: string, viewers: number): Promise<void>;
}
