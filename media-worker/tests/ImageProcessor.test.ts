import { expect, it } from 'bun:test';

import { ImageProcessor, InvalidImage } from '../src/ImageProcessor';
import { type Job } from '../src/messages';
import { bucketOf } from './bucketOf';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const PHOTO = await new Bun.Image(PIXEL).resize(1000, 500, { fit: 'fill' }).png().bytes();

async function run(content: Uint8Array, change: Partial<Job> = {}) {
  const { bucket, written } = bucketOf(content);
  const job = {
    context: null,
    keepGif: false,
    maxPixels: 1_000_000,
    source: 'incoming/a',
    target: 'avatars/a',
    widths: [64, 256, 2000],
    ...change
  };
  const result = await new ImageProcessor(bucket).process(job);
  const sizes: Record<string, unknown> = {};
  for (const [key, file] of written) {
    sizes[key] = await new Bun.Image(file).metadata();
  }
  return { result, sizes, written };
}

it('writes every size, none larger than the source', async () => {
  const { result, sizes } = await run(PHOTO);
  expect(sizes).toEqual({
    'avatars/a-2000.webp': { format: 'webp', height: 500, width: 1000 },
    'avatars/a-256.webp': { format: 'webp', height: 128, width: 256 },
    'avatars/a-64.webp': { format: 'webp', height: 32, width: 64 }
  });
  expect(result).toEqual({ format: 'webp', placeholder: expect.stringMatching(/^data:image\//) });
});

it('keeps a GIF only when asked to', async () => {
  const kept = await run(GIF, { keepGif: true });
  expect([...kept.written.keys()]).toEqual(['avatars/a.gif']);
  expect(kept.result.format).toBe('gif');
  expect((await run(GIF, { widths: [64] })).result.format).toBe('webp');
});

it('refuses a file that is not an image, and one with too many pixels', async () => {
  await expect(run(Buffer.from('<svg />'))).rejects.toBeInstanceOf(InvalidImage);
  await expect(run(PHOTO, { maxPixels: 499_999 })).rejects.toBeInstanceOf(InvalidImage);
});
