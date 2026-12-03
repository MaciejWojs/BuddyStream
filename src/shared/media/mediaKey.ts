import { randomUUIDv7 } from 'bun';

export function mediaKey(scope: string, id: string) {
  return `${scope}/${id}/${randomUUIDv7()}`;
}
