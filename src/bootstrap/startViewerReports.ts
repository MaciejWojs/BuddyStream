import { setTimeout } from 'node:timers/promises';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { type ReportViewers } from '@/modules/statistics/application/usecases/ReportViewers';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';

/** Every instance reports the viewers connected to it. */
export function startViewerReports(
  sockets: Pick<SocketServer, 'viewersByRoom'>,
  reportViewers: ReportViewers,
  intervalMs: number = APP_CONFIG.domain.limits.statistics.report_interval_ms
) {
  const instanceId = crypto.randomUUID();
  const stopped = new AbortController();

  async function run() {
    while (!stopped.signal.aborted) {
      const reports = [...sockets.viewersByRoom(streamRoom(''))].map(([streamId, viewers]) =>
        reportViewers.execute(new StreamId(streamId), instanceId, viewers)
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
