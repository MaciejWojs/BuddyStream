import { randomUUIDv7 } from 'bun';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

import { type IImageJobs, type ImageContext } from './imageJobs';
import { type IMediaStorage } from './IMediaStorage';
import { mediaKey, type MediaScope } from './mediaKey';

const { max_bytes: MAX_BYTES, max_pixels: MAX_PIXELS, widths: WIDTHS } = APP_CONFIG.domain.limits.images;

/** Reads only the header. Decoding the image is up to the worker. */
async function isAcceptable(image: Blob) {
  if (image.size > MAX_BYTES) {
    return false;
  }
  try {
    const { height, width } = await new Bun.Image(image).metadata();
    return width * height <= MAX_PIXELS;
  } catch {
    return false;
  }
}

/** Hands images over to the worker, which makes their sizes. Its answer comes to `FinishImage`. */
export class ImageUploads {
  constructor(
    private readonly storage: IMediaStorage,
    private readonly jobs: IImageJobs
  ) {}

  /** False when the file is not an image that we take. */
  async accept(image: Blob, scope: MediaScope, ownerId: string, context: ImageContext) {
    if (!(await isAcceptable(image))) {
      return false;
    }
    // A message of SQS is too small for the image itself.
    const source = `incoming/${randomUUIDv7()}`;
    await this.storage.upload(async (file) => {
      await file(source).write(await image.arrayBuffer());
    });
    await this.jobs.send({
      context,
      keepGif: scope === 'alerts',
      maxPixels: MAX_PIXELS,
      source,
      target: mediaKey(scope, ownerId),
      widths: WIDTHS[scope]
    });
    return true;
  }
}
