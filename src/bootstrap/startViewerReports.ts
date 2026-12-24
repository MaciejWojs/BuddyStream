import { setTimeout } from 'node:timers/promises';

import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { type ReportViewers } from '@/modules/statistics/application/usecases/ReportViewers';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

const INTERVAL_MS = 5_000;

/** Every instance reports the viewers connected to it. */
export function startViewerReports(
  sockets: Pick<SocketServer, 'usersByRoom'>,
  reportViewers: ReportViewers,
  intervalMs = INTERVAL_MS
) {
  const instanceId = crypto.randomUUID();
  const stopped = new AbortController();

  async function run() {
    while (!stopped.signal.aborted) {
      const reports = [...sockets.usersByRoom(streamRoom(''))].map(([streamId, users]) =>
        reportViewers.execute(new StreamId(streamId), instanceId, users.size)
      );
      for (const report of await Promise.allSettled(reports)) {
        if (report.status === 'rejected') {
          console.error('viewer report failed', report.reason);
        }
      }
      await setTimeout(intervalMs, undefined, { signal: stopped.signal }).catch(() => {});
    }
  }
  void run();

  return {
    stop() {
      stopped.abort();
    }
  };
}
