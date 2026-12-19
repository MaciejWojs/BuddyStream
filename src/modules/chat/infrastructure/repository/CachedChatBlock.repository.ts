import { z } from 'zod';

import { type IKeyValueStore } from '@/infrastructure/key-value/IKeyValueStore';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { uuidSchema } from '@/shared/scheamas/UUID';

import { ChatBlock } from '../../domain/entities/ChatBlock';
import { IChatBlockRepository } from '../../domain/repositories/IChatBlock.repository';

export type ChatBlockCache = Pick<IKeyValueStore, 'get' | 'set' | 'setIfAbsent'>;

/** How long an answer can stay in the cache if a write to it fails. */
const MAX_TTL_SECONDS = 60;
const NOT_BLOCKED = '-';

const cachedBlockSchema = z.compile(
  z.object({
    blockedBy: uuidSchema,
    createdAt: z.iso.datetime(),
    expiresAt: z.iso.datetime()
  })
);

/**
 * Keeps the answer of `find` in Valkey, because every chat message asks it. The database stays the source of truth:
 * `save` and `remove` write to it first and then put the new answer in the cache, which all instances share.
 */
export class CachedChatBlockRepository implements IChatBlockRepository {
  constructor(
    private readonly inner: IChatBlockRepository,
    private readonly cache: ChatBlockCache,
    private readonly now: () => Date = () => new Date()
  ) {}

  async find(channelId: ChannelId, userId: UserId) {
    const key = cacheKey(channelId, userId);
    const cached = await this.read(key, channelId, userId);
    if (cached !== undefined) {
      return cached;
    }
    const block = await this.inner.find(channelId, userId);
    // A block saved in the meantime has already written its key, which this older answer must not replace.
    await this.write(key, block, true);
    return block;
  }

  findByChannel(channelId: ChannelId) {
    return this.inner.findByChannel(channelId);
  }

  private async read(key: string, channelId: ChannelId, userId: UserId): Promise<ChatBlock | null | undefined> {
    try {
      const value = await this.cache.get(key);
      if (value === null) {
        return undefined;
      }
      if (value === NOT_BLOCKED) {
        return null;
      }
      const cached = cachedBlockSchema.parse(JSON.parse(value));
      const block = new ChatBlock(
        channelId,
        userId,
        new UserId(cached.blockedBy),
        new Date(cached.expiresAt),
        new Date(cached.createdAt)
      );
      // The key lives up to a second longer than the block.
      return block.expiresAt > this.now() ? block : null;
    } catch (error) {
      console.error('chat block cache read failed', key, error);
      return undefined;
    }
  }

  async remove(channelId: ChannelId, userId: UserId) {
    const removed = await this.inner.remove(channelId, userId);
    await this.write(cacheKey(channelId, userId), null, false);
    return removed;
  }

  async save(block: ChatBlock) {
    await this.inner.save(block);
    await this.write(cacheKey(block.channelId, block.userId), block, false);
  }

  private async write(key: string, block: ChatBlock | null, onlyIfAbsent: boolean) {
    const secondsLeft = block ? Math.ceil((block.expiresAt.getTime() - this.now().getTime()) / 1000) : 0;
    const [value, ttl] =
      block && secondsLeft > 0
        ? [
            JSON.stringify({
              blockedBy: block.blockedBy.value,
              createdAt: block.createdAt.toISOString(),
              expiresAt: block.expiresAt.toISOString()
            }),
            Math.min(secondsLeft, MAX_TTL_SECONDS)
          ]
        : [NOT_BLOCKED, MAX_TTL_SECONDS];
    try {
      if (onlyIfAbsent) {
        await this.cache.setIfAbsent(key, value, ttl);
      } else {
        await this.cache.set(key, value, ttl);
      }
    } catch (error) {
      console.error('chat block cache write failed', key, error);
    }
  }
}

function cacheKey(channelId: ChannelId, userId: UserId) {
  return `chat:block:${channelId.value}:${userId.value}`;
}
