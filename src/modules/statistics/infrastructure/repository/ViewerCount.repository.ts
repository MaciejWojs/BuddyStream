import { type HashStore } from '@/infrastructure/key-value/HashStore';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

import { startOfMinute } from '../../domain/minutes';
import { IViewerCountRepository } from '../../domain/repositories/IViewerCount.repository';

/** An instance that has not reported for this long is gone, or has no viewers left. */
const FRESH_MS = 15_000;
/** Counted from the last report. */
const TTL_SECONDS = 24 * 60 * 60;

/** Two hashes per stream: from the instance to its last report, and from the minute to all the viewers. */
export class ViewerCountRepository implements IViewerCountRepository {
  constructor(
    private readonly store: HashStore,
    private readonly now: () => number = Date.now
  ) {}

  async count(streamId: StreamId) {
    const reports = await this.store.getFields(instancesKey(streamId));
    let viewers = 0;
    for (const report of Object.values(reports)) {
      const [reported = 0, at = 0] = report.split('@').map(Number);
      if (this.now() - at < FRESH_MS) {
        viewers += reported;
      }
    }
    return viewers;
  }

  async findByMinute(streamId: StreamId) {
    const minutes = await this.store.getFields(minutesKey(streamId));
    return new Map(Object.entries(minutes).map(([minute, viewers]) => [Number(minute), Number(viewers)]));
  }

  async report(streamId: StreamId, instanceId: string, viewers: number) {
    const [instances, minutes] = [instancesKey(streamId), minutesKey(streamId)];
    await this.store.setField(instances, instanceId, `${viewers}@${this.now()}`);
    await this.store.setField(minutes, String(startOfMinute(this.now())), String(await this.count(streamId)));
    await Promise.all([this.store.expire(instances, TTL_SECONDS), this.store.expire(minutes, TTL_SECONDS)]);
  }
}

function instancesKey(streamId: StreamId) {
  return `statistics:viewers:${streamId.value}`;
}

function minutesKey(streamId: StreamId) {
  return `statistics:viewers-by-minute:${streamId.value}`;
}
