import { expect, it } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { silentWav } from '../silentWav';

const MP3 = Buffer.from(
  '/+MYxAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxDsAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxHYAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV/+MYxLEAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV',
  'base64'
);
const FLAC = Buffer.from(
  'ZkxhQ4AAACICQAJAAAALAAAMAfQA8AAAAyBq0A9H2K1PEgBbIrLKpI94//gkCADKAAAAznb/+GQIAd/lAAAAzwo=',
  'base64'
);

function setup() {
  const { media, useCases } = appTest();
  const streamerId = new UserId();
  return {
    change: (sound: Blob | null) => useCases.alerts.changeAlertSound().execute(streamerId, 'follow', sound),
    find: async () => {
      const settings = await useCases.alerts.listAlertSettings().execute(streamerId);
      return settings.find(({ kind }) => kind === 'follow')!;
    },
    media,
    streamerId
  };
}

it.each([
  ['wav', silentWav(1)],
  ['mp3', MP3],
  ['flac', FLAC]
])('keeps a sound in %s', async (extension, sound) => {
  const { change, find, media, streamerId } = setup();
  const key = (await change(new Blob([sound])))!;

  expect(key).toStartWith(`alerts/${streamerId.value}/`);
  expect(key).toEndWith(`.${extension}`);
  expect(Buffer.from(media.get(key)!)).toEqual(sound);
  expect((await find()).soundKey).toBe(key);
});

it('replaces and removes the sound together with its file', async () => {
  const { change, find, media } = setup();
  await change(new Blob([MP3]));
  await change(new Blob([FLAC]));
  expect(media.size).toBe(1);

  await change(null);
  expect(media.size).toBe(0);
  expect((await find()).soundKey).toBeNull();
});

it('shows an alert until its sound ends, but not shorter than one without a sound', async () => {
  const { change, find } = setup();
  expect((await find()).shownSeconds).toBe(6);
  await change(new Blob([silentWav(1)]));
  expect((await find()).shownSeconds).toBe(6);
  await change(new Blob([silentWav(20)]));
  expect((await find()).shownSeconds).toBe(20);
  await change(null);
  expect((await find()).shownSeconds).toBe(6);
});

it('takes a sound of 30 seconds, but not a longer one', async () => {
  const { change } = setup();
  expect(await change(new Blob([silentWav(30)]))).toEndWith('.wav');
  await expect(change(new Blob([silentWav(31)]))).rejects.toMatchObject({ code: 'alert.sound.too_long' });
});

it('refuses a file that is not a sound, and one that is too large', async () => {
  const { change, media } = setup();
  await expect(change(new Blob(['<svg />']))).rejects.toMatchObject({ code: 'alert.sound.invalid' });
  const large = new Blob([MP3, new Uint8Array(APP_CONFIG.domain.limits.alerts.max_sound_bytes)]);
  await expect(change(large)).rejects.toMatchObject({ code: 'alert.sound.too_large' });
  expect(media.size).toBe(0);
});

it('does not parse a file that is too large for an MP3 of 30 seconds', async () => {
  const { change } = setup();
  const mp3 = new Blob([MP3, Buffer.alloc(2 * 1024 * 1024, 0xff)]);
  await expect(change(mp3)).rejects.toMatchObject({ code: 'alert.sound.too_long' });
  await expect(change(new Blob([Buffer.alloc(2 * 1024 * 1024)]))).rejects.toMatchObject({
    code: 'alert.sound.invalid'
  });
});
