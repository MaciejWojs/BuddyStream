import { expect, it } from 'bun:test';

import { withoutGifMetadata } from '@/shared/media/withoutGifMetadata';

const HEADER = Buffer.from('R0lGODlhAQABAIAAAAAAAP///w==', 'base64');
const LOOP = Buffer.from('\x21\xff\x0bNETSCAPE2.0\x03\x01\x00\x00\x00', 'latin1');
const FRAME = Buffer.from(
  '\x21\xf9\x04\x00\x0a\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00',
  'latin1'
);
const TRAILER = Buffer.of(0x3b);

const COMMENT = Buffer.from('\x21\xfe\x04dom!\x00', 'latin1');
const XMP = Buffer.from('\x21\xff\x0bXMP DataXMP\x03gps\x00', 'latin1');

it('leaves only the frames and the loop', () => {
  const gif = Buffer.concat([HEADER, COMMENT, LOOP, XMP, FRAME, COMMENT, FRAME, TRAILER, Buffer.from('after the end')]);
  expect(withoutGifMetadata(gif)).toEqual(Buffer.concat([HEADER, LOOP, FRAME, FRAME, TRAILER]));
});

it('refuses a GIF that ends inside a frame', () => {
  expect(() => withoutGifMetadata(Buffer.concat([HEADER, FRAME.subarray(0, 20)]))).toThrow(RangeError);
});
