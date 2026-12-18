import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChatBlock } from '@/modules/chat/domain/entities/ChatBlock';
import { ChatBlockInsert, ChatBlockSelect } from '@/modules/chat/infrastructure/dao/IChatBlock.dao';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export class ChatBlockMapper {
  static toDomain(block: ChatBlockSelect): ChatBlock {
    return new ChatBlock(
      new ChannelId(block.channel_id),
      new UserId(block.user_id),
      new UserId(block.blocked_by),
      block.expires_at,
      block.created_at
    );
  }

  static toPersistence(block: ChatBlock): ChatBlockInsert {
    return {
      channel_id: block.channelId.value,
      user_id: block.userId.value,
      blocked_by: block.blockedBy.value,
      expires_at: block.expiresAt,
      created_at: block.createdAt
    };
  }
}
