import { OpenAPIHono } from '@hono/zod-openapi';
import { type SecureHeadersVariables } from 'hono/secure-headers';

import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { pushEvents } from '@/infrastructure/sse/pushEvents';
import { chatOverlayEvents } from '@/infrastructure/sse/UserEvents';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { defaultHook } from '@/shared/api/openapi/defaultHook';
import { overlayHeaders } from '@/shared/api/overlay/overlayHeaders';
import { pagesOf } from '@/shared/api/overlay/sendToPages';
import { requireSession } from '@/shared/api/session';
import { ENV } from '@/shared/types/HonoENV';

import { ChatMessageBody } from '../domain/value-objects/ChatMessageBody';
import { showMessage } from './chatOverlayBroadcast';
import { ChatOverlayPage } from './ChatOverlayPage';
import { chatOverlayPageRoute, testChatOverlayRoute, watchChatOverlayRoute } from './openapi/chatOverlay';

type PageENV = ENV & { Variables: SecureHeadersVariables };

export function createChatOverlayRouter(useCases: UseCaseFactory) {
  const chatOverlayRouter = new OpenAPIHono<PageENV>({ defaultHook });
  chatOverlayRouter.use('/:username', overlayHeaders());

  return chatOverlayRouter
    .openapi(chatOverlayPageRoute, async (c) => {
      await useCases.alerts.findAlertStreamer().execute(new Username(c.req.valid('param').username));
      c.header('Cache-Control', 'no-store');
      return c.html(<ChatOverlayPage language={c.get('language')} nonce={c.get('secureHeadersNonce')} />, 200);
    })
    .openapi(watchChatOverlayRoute, async (c) => {
      const query = useCases.alerts.findAlertStreamer();
      const streamerId = await query.execute(new Username(c.req.valid('param').username));
      const { value } = streamerId;
      return pushEvents(c, chatOverlayEvents, {
        expiresAt: Number.POSITIVE_INFINITY,
        findFirst: async () =>
          (await useCases.chat.listOverlayMessages().execute(streamerId)).map((sent) => showMessage(sent)),
        owner: value,
        userId: pagesOf(value, c.get('language'))
      });
    });
}

export function createOwnChatOverlayRouter(useCases: UseCaseFactory) {
  return new OpenAPIHono<ENV>({ defaultHook }).openapi(testChatOverlayRoute, async (c) => {
    const session = requireSession(c);

    const command = useCases.chat.testChatOverlay();
    await command.execute(new UserId(session.sub), new ChatMessageBody(c.req.valid('json').body));
    return c.body(null, 204);
  });
}
