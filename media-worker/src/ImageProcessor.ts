import { type S3Client } from 'bun';

import { type Job } from './messages';
import { withoutGifMetadata } from './withoutGifMetadata';

/** The file is to blame, so another attempt would end in the same way. */
export class InvalidImage extends Error {}

/** Makes the files of one image. Repeating it writes the same files again. */
export class ImageProcessor {
  constructor(private readonly bucket: Pick<S3Client, 'file' | 'write'>) {}

  async process(job: Job) {
    const content = await this.bucket.file(job.source).bytes();
    const { files, format, placeholder } = await this.convert(content, job).catch((error: unknown) => {
      throw new InvalidImage('The image cannot be read', { cause: error });
    });
    await Promise.all(files.map(({ content, key }) => this.bucket.write(key, content)));
    return { format, placeholder };
  }

  private async convert(content: Uint8Array, { keepGif, maxPixels, target, widths }: Job) {
    const open = () => new Bun.Image(content, { maxPixels });
    const { format } = await open().metadata();
    const placeholder = await open().placeholder();
    if (keepGif && format === 'gif') {
      const files = [{ content: withoutGifMetadata(content), key: `${target}.gif` }];
      return { files, format: 'gif' as const, placeholder };
    }

    const files: { content: Uint8Array; key: string }[] = [];
    // One after another. Each of them takes the memory of the whole decoded image.
    for (const width of widths) {
      const resized = open().resize(width, undefined, { withoutEnlargement: true });
      files.push({ content: await resized.webp().bytes(), key: `${target}-${width}.webp` });
    }
    return { files, format: 'webp' as const, placeholder };
  }
}
