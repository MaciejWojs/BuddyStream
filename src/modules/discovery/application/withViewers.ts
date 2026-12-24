import { IViewerCountRepository } from '@/modules/statistics/domain/repositories/IViewerCount.repository';

import { type LiveStream } from '../domain/repositories/IDiscovery.repository';

export type WatchedStream = LiveStream & { viewers: number };

/** The most watched come first. */
export async function withViewers(streams: LiveStream[], viewerCountRepository: IViewerCountRepository) {
  const watched = await Promise.all(
    streams.map(async (stream) => ({ ...stream, viewers: await viewerCountRepository.count(stream.id) }))
  );
  return watched.sort(
    (left, right) => right.viewers - left.viewers || right.startedAt.getTime() - left.startedAt.getTime()
  );
}
