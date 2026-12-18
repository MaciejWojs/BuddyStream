import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

import { ChatError } from '../errors/ChatErrors';

const { max_block_seconds: MAX_SECONDS, min_block_seconds: MIN_SECONDS } = APP_CONFIG.domain.limits.chat;

const durationSchema = z.compile(z.number().int().min(MIN_SECONDS).max(MAX_SECONDS));

export class ChatBlockDuration {
  constructor(readonly seconds: number) {
    if (!durationSchema.validate(seconds)) {
      throw new ChatError('chat.block.duration.invalid');
    }
  }

  since(start: Date): Date {
    return new Date(start.getTime() + this.seconds * 1000);
  }
}
