import { expect, it } from 'bun:test';

import { broadcastAlerts } from '@/modules/alerts/api/alertBroadcast';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type UserEvent } from '@/shared/events/UserEvent';

import { appTest } from '../../appTestContext';
import { queuedAlert } from '../queuedAlert';

it.each([
  ['{nick} obserwuje kanał', '</strong> is now following', '</strong> obserwuje kanał'],
  ['{nick} is now following', '</strong> is now following', '</strong> obserwuje kanał'],
  ['Witaj, {nick}!', 'Witaj, <strong>', 'Witaj, <strong>'],
  ['{nick} obserwuje kanał!', '</strong> obserwuje kanał!', '</strong> obserwuje kanał!']
])('shows "%s" as "%s" in English and "%s" in Polish', async (message, english, polish) => {
  const { events } = appTest();
  const shown: Record<string, UserEvent> = {};
  const streamerId = new UserId();
  const pages = {
    send([page]: string[], event: UserEvent) {
      shown[page!.split(':')[1]!] = event;
    }
  };
  broadcastAlerts(events, pages, { send() {} });
  await events.publish('alert.raised', { alert: { ...queuedAlert(), kind: 'follow', message }, streamerId });

  expect(shown).toMatchObject({
    en: { data: { html: expect.stringContaining(english) } },
    pl: { data: { html: expect.stringContaining(polish) } }
  });
});
