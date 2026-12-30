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

it('takes 30 seconds of MP3 in its best quality', async () => {
  const { change } = setup();
  // 320 kbit/s and 44.1 kHz, so 1152 samples in 1044 bytes.
  const frame = Buffer.alloc(1044);
  frame.write('fffbe000', 'hex');
  const frames = Math.floor((30 * 44_100) / 1152);
  expect(await change(new Blob([Buffer.concat(Array<Buffer>(frames).fill(frame))]))).toEndWith('.mp3');
});

it.each([
  ['wav', silentWav(1)],
  ['flac', FLAC]
])('keeps only the sound of a %s that starts with ID3', async (extension, sound) => {
  const { change, media } = setup();
  const id3 = Buffer.from('ID3\x04\0\0\0\0\0\x02ab', 'latin1');
  const key = (await change(new Blob([id3, id3, sound])))!;
  expect(key).toEndWith(`.${extension}`);
  expect(Buffer.from(media.get(key)!)).toEqual(sound);
});

it.each([
  ['WAV', silentWav(1).subarray(0, 20)],
  ['FLAC', FLAC.subarray(0, 20)],
  ['ID3', Buffer.from('ID3\x04\0\0\x7f\x7f\x7f\x7f', 'latin1')]
])('refuses a %s file that ends too early', async (_, file) => {
  const { change } = setup();
  await expect(change(new Blob([file]))).rejects.toMatchObject({ code: 'alert.sound.invalid' });
});

// Each of them kept the parser busy for 1 to 6 seconds, in which the backend answered nobody.
it.each([
  ['headers of MP3', Buffer.alloc(11 * 1024 * 1024, Buffer.from('fffb0000', 'hex'))],
  ['tags ID3', Buffer.alloc(11 * 1024 * 1024, Buffer.from('ID3\x04\0\0\0\0\0\0', 'latin1'))],
  [
    'blocks of FLAC',
    Buffer.concat([Buffer.from('fLaC'), Buffer.alloc(11 * 1024 * 1024, '\x03\0\0\0'), FLAC.subarray(4)])
  ]
])('goes quickly through a file full of empty %s', async (_, file) => {
  const { change } = setup();
  const start = performance.now();
  await change(new Blob([file])).catch(() => {});
  expect(performance.now() - start).toBeLessThan(1000);
});
