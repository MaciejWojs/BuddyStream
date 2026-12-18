import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { ChatMessageEventMapper } from '@/shared/mappers/ChatMessageEventMapper';
import { ChatMessageMapper } from '@/shared/mappers/ChatMessageMapper';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageEvent } from '../../domain/entities/ChatMessageEvent';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { IChatMessageDao } from '../dao/IChatMessage.dao';

export class ChatMessageRepository implements IChatMessageRepository {
  constructor(private readonly chatMessageDao: IChatMessageDao) {
    this.chatMessageDao = chatMessageDao;
  }

  async findById(id: ChatMessageId) {
    const row = await this.chatMessageDao.findById(id.value);
    if (!row) {
      return null;
    }
    return ChatMessageMapper.toDomain(row);
  }

  async findDeletedBy(id: ChatMessageId) {
    const actorId = await this.chatMessageDao.findDeletedBy(id.value);
    return actorId ? new UserId(actorId) : null;
  }

  async findRecentByStream(streamId: StreamId, limit: number) {
    const rows = await this.chatMessageDao.findRecentByStream(streamId.value, limit);
    return rows.reverse().map((row) => ChatMessageMapper.toDomain(row));
  }

  async findRemovedByOthers(streamId: StreamId, limit: number) {
    const rows = await this.chatMessageDao.findRemovedByOthers(streamId.value, limit);
    return rows.map(({ deletedBy, message }) => ({
      deletedBy: new UserId(deletedBy),
      message: ChatMessageMapper.toDomain(message)
    }));
  }

  async moderate(message: ChatMessage, event: ChatMessageEvent) {
    await this.chatMessageDao.moderate(
      ChatMessageMapper.toPersistence(message),
      ChatMessageEventMapper.toPersistence(event)
    );
  }

  async save(message: ChatMessage) {
    const persistence = ChatMessageMapper.toPersistence(message);
    const existing = await this.chatMessageDao.findById(message.id.value);
    if (existing) {
      await this.chatMessageDao.update(persistence);
      return;
    }
    await this.chatMessageDao.create(persistence);
  }
}
