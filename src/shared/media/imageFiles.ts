import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

import { type MediaScope } from './mediaKey';

const { widths: WIDTHS } = APP_CONFIG.domain.limits.images;

/** All files of an image, from the smallest. A key with an extension is a single file, such as a GIF. */
export function imageFiles(key: string, scope: MediaScope) {
  return /\.\w+$/.test(key) ? [key] : WIDTHS[scope].map((width) => `${key}-${width}.webp`);
}
