import { OpenAPIHono } from '@hono/zod-openapi';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { listPermissionsRoute } from './openapi/permissions';

export function createPermissionsRouter(useCases: UseCaseFactory) {
  return new OpenAPIHono<ENV>({ defaultHook }).openapi(listPermissionsRoute, async (c) => {
    const session = requireSession(c);

    const query = useCases.authorization.listGlobalPermissions();
    const permissions = await query.execute(new UserId(session.sub));
    return c.json(permissions, 200);
  });
}
