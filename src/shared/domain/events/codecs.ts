import { z } from 'zod';

import { uuidSchema } from '../../schemas/base-types';
import { type BaseUUID } from '../../value-objects/BaseUUID';

/** Codecs describe a value in the domain and in JSON at once, so an event can travel to another instance and back. */

export const dateCodec = z.codec(z.iso.datetime(), z.date(), {
  decode: (value) => new Date(value),
  encode: (date) => date.toISOString()
});

/** Refuses an id of another kind, which TypeScript accepts, as all ids have the same shape. */
export function idCodec<Id extends BaseUUID>(Id: new (id: string) => Id) {
  return z.codec(uuidSchema, z.instanceof(Id), {
    decode: (value) => new Id(value),
    encode: (id) => id.value
  });
}
