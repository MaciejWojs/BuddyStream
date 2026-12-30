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

import { AlertMessage } from '../domain/value-objects/AlertMessage';
import { AlertsPage } from './AlertsPage';
import {
  alertsPageRoute,
  changeAlertImageRoute,
  changeAlertSettingsRoute,
  changeAlertSoundRoute,
  clearAlertQueueRoute,
  findAlertQueueRoute,
  listAlertSettingsRoute,
  removeAlertImageRoute,
  removeAlertSoundRoute,
  removeQueuedAlertRoute,
  testAlertRoute,
  watchAlertsRoute
} from './openapi/alerts';
import { wireAlertQueue } from './wireAlertQueue';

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
  const ownAlertsRouter = new OpenAPIHono<ENV>({ defaultHook })
    .openapi(listAlertSettingsRoute, async (c) => {
      const session = requireSession(c);

      const settings = await useCases.alerts.listAlertSettings().execute(new UserId(session.sub));
      return c.json(
        settings.map(({ enabled, imageKey, kind, message, soundKey, volume }) => ({
          enabled,
          image_key: imageKey,
          kind,
          message: message.value,
          sound_key: soundKey,
          volume
        })),
        200
      );
    })
    .openapi(changeAlertSettingsRoute, async (c) => {
      const session = requireSession(c);

      const { enabled, message, volume } = c.req.valid('json');
      const { kind } = c.req.valid('param');
      const command = useCases.alerts.changeAlertSettings();
      await command.execute(new UserId(session.sub), kind, enabled, new AlertMessage(message), volume);
      return c.body(null, 204);
    })
    .openapi(changeAlertImageRoute, async (c) => {
      const session = requireSession(c);

      const { image } = c.req.valid('form');
      const command = useCases.alerts.changeAlertImage();
      await command.execute(new UserId(session.sub), c.req.valid('param').kind, image);
      return c.body(null, 202);
    })
    .openapi(removeAlertImageRoute, async (c) => {
      const session = requireSession(c);

      const command = useCases.alerts.saveAlertImage();
      await command.execute(new UserId(session.sub), c.req.valid('param').kind, null);
      return c.body(null, 204);
    })
    .openapi(changeAlertSoundRoute, async (c) => {
      const session = requireSession(c);

      const { sound } = c.req.valid('form');
      const command = useCases.alerts.changeAlertSound();
      const soundKey = await command.execute(new UserId(session.sub), c.req.valid('param').kind, sound);
      return c.json({ sound_key: soundKey }, 200);
    })
    .openapi(removeAlertSoundRoute, async (c) => {
      const session = requireSession(c);

      const command = useCases.alerts.changeAlertSound();
      await command.execute(new UserId(session.sub), c.req.valid('param').kind, null);
      return c.body(null, 204);
    })
    .openapi(testAlertRoute, async (c) => {
      const session = requireSession(c);

      const command = useCases.alerts.raiseAlert();
      const streamerId = new UserId(session.sub);
      await command.execute(streamerId, c.req.valid('param').kind, streamerId, { isTest: true });
      return c.body(null, 204);
    })
    .openapi(findAlertQueueRoute, async (c) => {
      const session = requireSession(c);

      const queue = await useCases.alerts.findAlertQueue().execute(new UserId(session.sub));
      return c.json(wireAlertQueue(queue), 200);
    })
    .openapi(clearAlertQueueRoute, async (c) => {
      const session = requireSession(c);

      await useCases.alerts.clearAlertQueue().execute(new UserId(session.sub));
      return c.body(null, 204);
    })
    .openapi(removeQueuedAlertRoute, async (c) => {
      const session = requireSession(c);

      const command = useCases.alerts.removeQueuedAlert();
      await command.execute(new UserId(session.sub), c.req.valid('param').alertId);
      return c.body(null, 204);
    });

  return ownAlertsRouter;
}
