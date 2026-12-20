import { OpenAPIHono } from '@hono/zod-openapi';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { ENV } from '@/shared/types/HonoENV';

import { type SystemHealth } from '../application/SystemHealth';
import { infoRoute, livenessRoute, readinessRoute } from './openapi/system';

export function createSystemRouter(system: SystemHealth) {
  return new OpenAPIHono<ENV>({ defaultHook })
    .openapi(livenessRoute, (c) => c.json({ state: system.state }, 200))
    .openapi(readinessRoute, async (c) => {
      const readiness = await system.readiness();
      return c.json(readiness, readiness.ready ? 200 : 503);
    })
    .openapi(infoRoute, (c) => c.json({ name: APP_CONFIG.core.appName, version: APP_CONFIG.core.appVersion }, 200));
}
