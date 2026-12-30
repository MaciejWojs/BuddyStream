import { OpenAPIHono } from '@hono/zod-openapi';
import { NONCE, secureHeaders, type SecureHeadersVariables } from 'hono/secure-headers';

import { EnvProvider } from '@/config/runtime/EnvProvider';
import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { pushEvents } from '@/infrastructure/sse/pushEvents';
import { alertEvents } from '@/infrastructure/sse/UserEvents';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { AlertsPage } from './AlertsPage';
import { alertsPageRoute, testAlertRoute, watchAlertsRoute } from './openapi/alerts';

type PageENV = ENV & { Variables: SecureHeadersVariables };

export function createAlertsRouter(useCases: UseCaseFactory) {
  const alertsRouter = new OpenAPIHono<PageENV>({ defaultHook });
  alertsRouter.use(
    '/:username',
    secureHeaders({
      contentSecurityPolicy: {
        baseUri: ["'none'"],
        // The studio shows the page as a preview.
        frameAncestors: [EnvProvider.getInstance().get('CLIENT_ORIGIN')],
        objectSrc: ["'none'"],
        scriptSrc: [NONCE]
      },
      xFrameOptions: false
    })
  );

  return alertsRouter
    .openapi(alertsPageRoute, async (c) => {
      await useCases.alerts.findAlertStreamer().execute(new Username(c.req.valid('param').username));
      c.header('Cache-Control', 'no-store');
      return c.html(<AlertsPage nonce={c.get('secureHeadersNonce')} />, 200);
    })
    .openapi(watchAlertsRoute, async (c) => {
      const query = useCases.alerts.findAlertStreamer();
      const { value } = await query.execute(new Username(c.req.valid('param').username));
      return pushEvents(c, alertEvents, { expiresAt: Number.POSITIVE_INFINITY, owner: value, userId: value });
    });
}

export function createOwnAlertsRouter(useCases: UseCaseFactory) {
  const ownAlertsRouter = new OpenAPIHono<ENV>({ defaultHook }).openapi(testAlertRoute, async (c) => {
    const session = requireSession(c);

    const command = useCases.alerts.raiseAlert();
    const streamerId = new UserId(session.sub);
    await command.execute(streamerId, c.req.valid('param').kind, streamerId);
    return c.body(null, 204);
  });

  return ownAlertsRouter;
}
