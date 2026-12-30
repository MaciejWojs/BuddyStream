import { expect, it } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { AlertMessage } from '@/modules/alerts/domain/value-objects/AlertMessage';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
/** Two frames. */
const GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH/C05FVFNDQVBFMi4wAwEAAAAh+QQACgAAACwAAAAAAQABAAACAkQBACH5BAAKAAAALAAAAAABAAEAAAICTAEAOw==',
  'base64'
);

function setup() {
  const { media, useCases } = appTest();
  const streamerId = new UserId();
  return {
    change: (image: Blob | null) => useCases.alerts.changeAlertImage().execute(streamerId, 'follow', image),
    find: async () => {
      const settings = await useCases.alerts.listAlertSettings().execute(streamerId);
      return settings.find(({ kind }) => kind === 'follow')!;
    },
    media,
    streamerId,
    useCases
  };
}

it('keeps every frame of a GIF', async () => {
  const { change, find, media, streamerId } = setup();
  const key = (await change(new Blob([GIF])))!;

  expect(key).toStartWith(`alerts/${streamerId.value}/`);
  expect(key).toEndWith('.gif');
  expect(Buffer.from(media.get(key)!)).toEqual(GIF);
  expect((await find()).imageKey).toBe(key);
});

it('replaces and removes the image together with its file, and keeps the message', async () => {
  const { change, find, media, streamerId, useCases } = setup();
  await useCases.alerts.changeAlertSettings().execute(streamerId, 'follow', false, new AlertMessage('Cześć'), 50);
  await change(new Blob([GIF]));
  const key = (await change(new Blob([PNG])))!;
  expect(key).toEndWith('.webp');
  expect(media.size).toBe(1);

  await change(null);
  expect(media.size).toBe(0);
  expect(await find()).toMatchObject({ enabled: false, imageKey: null, message: { value: 'Cześć' }, volume: 50 });
});

it('refuses a file that is not an image, and one that is too large', async () => {
  const { change, media } = setup();
  await expect(change(new Blob(['<svg />']))).rejects.toMatchObject({ code: 'alert.image.invalid' });
  const large = new Blob([GIF, new Uint8Array(APP_CONFIG.domain.limits.alerts.max_image_bytes)]);
  await expect(change(large)).rejects.toMatchObject({ code: 'alert.image.too_large' });
  expect(media.size).toBe(0);
});
