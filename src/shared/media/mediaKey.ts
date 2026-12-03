import { randomUUIDv7 } from 'bun';

export type MediaScope = 'avatars' | 'thumbnails';

export function mediaKey(scope: MediaScope, id: string) {
  return `${scope}/${id}/${randomUUIDv7()}`;
}
