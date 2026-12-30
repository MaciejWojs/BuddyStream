import { expect, it } from 'bun:test';

import { finishImage } from '@/bootstrap/finishImage';
import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { AlertMessage } from '@/modules/alerts/domain/value-objects/AlertMessage';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

function setup() {
  const { events, finishImages, imageJobs, media, useCases } = appTest();
  const streamerId = new UserId();
  return {
    change: (image = new Blob([GIF])) => useCases.alerts.changeAlertImage().execute(streamerId, 'follow', image),
    find: async () => {
      const settings = await useCases.alerts.listAlertSettings().execute(streamerId);
      return settings.find(({ kind }) => kind === 'follow')!;
    },
    finish: (result: Parameters<typeof finishImage>[2]) => finishImage(useCases, events, result),
    finishImages,
    imageJobs,
    media,
    remove: () => useCases.alerts.saveAlertImage().execute(streamerId, 'follow', null),
    streamerId,
    useCases
  };
}

it('asks the worker to keep a GIF, and uses its only file', async () => {
  const { change, find, finish, imageJobs, streamerId } = setup();
  await change();
  const { context, keepGif, target } = imageJobs[0]!;
  expect(keepGif).toBe(true);
  expect(target).toStartWith(`alerts/${streamerId.value}/`);

  await finish({ context, format: 'gif', placeholder: '', status: 'done', target });
  expect((await find()).imageKey).toBe(`${target}.gif`);
});

it('replaces and removes the image together with its files, and keeps the message', async () => {
  const { change, find, finishImages, media, remove, streamerId, useCases } = setup();
  await useCases.alerts.changeAlertSettings().execute(streamerId, 'follow', false, new AlertMessage('Cześć'), 50);
  await change();
  await finishImages();
  const { imageKey } = await find();
  await change();
  expect((await find()).imageKey).toBe(imageKey);
  await finishImages();
  expect((await find()).imageKey).not.toBe(imageKey);
  expect(media.size).toBe(APP_CONFIG.domain.limits.images.widths.alerts.length);

  await remove();
  expect(media.size).toBe(0);
  expect(await find()).toMatchObject({ enabled: false, imageKey: null, message: { value: 'Cześć' }, volume: 50 });
});

it('keeps the newer image when the older one is ready later, or twice', async () => {
  const { change, find, finishImages, imageJobs, media } = setup();
  await change();
  await change();
  const newer = imageJobs[1]!.target;
  imageJobs.push(imageJobs[1]!);
  imageJobs.reverse();
  await finishImages();
  expect((await find()).imageKey).toBe(newer);
  expect(media.size).toBe(APP_CONFIG.domain.limits.images.widths.alerts.length);
});

it('refuses a file that is not an image, and one that is too large', async () => {
  const { change, imageJobs, media } = setup();
  await expect(change(new Blob(['<svg />']))).rejects.toMatchObject({ code: 'alert.image.invalid' });
  const large = new Blob([GIF, new Uint8Array(APP_CONFIG.domain.limits.alerts.max_image_bytes)]);
  await expect(change(large)).rejects.toMatchObject({ code: 'alert.image.too_large' });
  expect(media.size).toBe(0);
  expect(imageJobs).toEqual([]);
});
