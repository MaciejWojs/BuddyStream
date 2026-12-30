import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { textSchema } from '@/shared/schemas/base-types';

import { AlertError } from '../errors/AlertErrors';

/** Replaced with the name of the user the alert is about. A message may also do without it. */
export const NICK = '{nick}';

const alertMessageSchema = z.compile(textSchema.min(1).max(APP_CONFIG.database.limits.alerts.max_message_length));

export class AlertMessage {
  readonly value: string;

  constructor(message: string) {
    this.value = message.trim();
    if (!alertMessageSchema.validate(this.value)) {
      throw new AlertError('alert.message.invalid');
    }
  }
}
