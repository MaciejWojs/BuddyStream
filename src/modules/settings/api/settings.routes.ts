import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { changeSettingsRoute } from './changeSettings.route';

export function createSettingsRouter(useCases: UseCaseFactory) {
  return new OpenAPIHono<ENV>({ defaultHook }).openapi(changeSettingsRoute, async (c) => {
    const session = requireSession(c);

    const command = useCases.settings.changeUserSettings();
    return c.json(await command.execute(new UserId(session.sub), c.req.valid('json')), 200);
  });
}
