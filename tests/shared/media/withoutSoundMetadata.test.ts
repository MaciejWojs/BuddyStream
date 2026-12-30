import { expect, it } from 'bun:test';

import { withoutSoundMetadata } from '@/shared/media/withoutSoundMetadata';

import { silentWav } from '../../alerts/silentWav';

const SOUND = Buffer.from([0xff, 0xfb, 1, 2, 3]);
const latin1 = (text: string) => Buffer.from(text, 'latin1');

it('leaves out the tags of MP3', () => {
  const id3v2 = latin1('ID3\x04\x00\x00\x00\x00\x01\x02' + 'x'.repeat(130));
  const id3v1 = latin1('TAG' + 'x'.repeat(125));
  const apeEnd = (flags: string) =>
    latin1(`APETAGEX\xd0\x07\x00\x00\x24\x00\x00\x00\x01\x00\x00\x00\x00\x00\x00${flags}${'\0'.repeat(8)}`);
  const ape = Buffer.concat([apeEnd('\xa0'), latin1('home'), apeEnd('\x80')]);

  expect(withoutSoundMetadata(Buffer.concat([id3v2, SOUND, ape, id3v1]))).toEqual({ content: SOUND, format: 'mp3' });
  expect(withoutSoundMetadata(SOUND)).toEqual({ content: SOUND, format: 'mp3' });
});

it('leaves out the comments and covers of FLAC', () => {
  const info = latin1('\x00\x00\x00\x02ab');
  const comment = latin1('\x04\x00\x00\x03dom');
  const cover = latin1('\x86\x00\x00\x03jpg');

  const flac = Buffer.concat([latin1('fLaC'), info, comment, cover, SOUND]);
  expect(withoutSoundMetadata(flac)).toEqual({
    content: Buffer.concat([latin1('fLaC\x80\x00\x00\x02ab'), SOUND]),
    format: 'flac'
  });
});

it('leaves out the descriptions of WAV', () => {
  const wav = silentWav(1);
  const described = Buffer.concat([wav.subarray(0, 36), latin1('LIST\x03\x00\x00\x00dom\x00'), wav.subarray(36)]);
  expect(withoutSoundMetadata(described)).toEqual({ content: wav, format: 'wav' });
});

it('keeps one part of each kind, because a million of empty ones would keep the parser busy', () => {
  const wav = silentWav(1);
  const repeated = Buffer.concat([wav, latin1('data\x00\x00\x00\x00'.repeat(3))]);
  expect(withoutSoundMetadata(repeated).content).toEqual(wav);

  const info = latin1('\x00\x00\x00\x02ab');
  const flac = Buffer.concat([latin1('fLaC'), info, info, latin1('\x80\x00\x00\x02ab'), SOUND]);
  expect(withoutSoundMetadata(flac).content).toEqual(Buffer.concat([latin1('fLaC\x80\x00\x00\x02ab'), SOUND]));
});
