import { OpenAPIHono } from '@hono/zod-openapi';
import { streamSSE } from 'hono/streaming';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { userEvents } from '@/infrastructure/sse/UserEvents';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { getMonthlyStatisticsRoute } from './openapi/getMonthlyStatistics';
import { watchLiveStatisticsRoute } from './openapi/watchLiveStatistics';
import { wireStatistics } from './statistics.wire';

const INTERVAL_MS = APP_CONFIG.domain.limits.statistics.watch_interval_ms;

export function createStatisticsRouter(useCases: UseCaseFactory) {
  const statisticsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(getMonthlyStatisticsRoute, async (c) => {
      const session = requireSession(c);

      const query = useCases.statistics.getMonthlyStatistics();
      return c.json(await query.execute(new UserId(session.sub)), 200);
    })
    .openapi(watchLiveStatisticsRoute, (c) => {
      const session = requireSession(c);

      const ownerId = new UserId(session.sub);
      const expiresAt = session.exp * 1000;
      const query = useCases.statistics.getLiveStatistics();
      return streamSSE(c, async (stream) => {
        const forget = userEvents.onClose(session.sid, () => {
          void stream.close();
        });
        stream.onAbort(forget);
        try {
          while (!stream.aborted && !stream.closed && Date.now() < expiresAt) {
            const statistics = await query.execute(ownerId);
            // Also without a stream: it keeps the connection open, and the page learns when the next one starts.
            await stream.writeSSE({
              data: JSON.stringify(statistics && wireStatistics(statistics)),
              event: 'statistics'
            });
            await stream.sleep(Math.min(INTERVAL_MS, Math.max(0, expiresAt - Date.now())));
          }
        } finally {
          forget();
        }
      });
    });

  return statisticsRouter;
}
