import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatError } from '../../domain/errors/ChatErrors';
import { ChatMessageChange, IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageId } from '../../domain/value-objects/ChatMessageId';
import { IChatMessageDao } from '../dao/IChatMessage.dao';
import { ChatMessageMapper } from '../mappers/ChatMessage.mapper';
import { ChatMessageEditMapper } from '../mappers/ChatMessageEdit.mapper';
import { ChatMessageEventMapper } from '../mappers/ChatMessageEvent.mapper';

export class ChatMessageRepository implements IChatMessageRepository {
  constructor(private readonly chatMessageDao: IChatMessageDao) {
    this.chatMessageDao = chatMessageDao;
  }

  async add(message: ChatMessage) {
    const row = await this.chatMessageDao.create(ChatMessageMapper.toPersistence(message));
    return row !== null;
  }

  async change<Change extends ChatMessageChange>(
    id: ChatMessageId,
    decide: (message: ChatMessage, deletedBy: UserId | null) => Change
  ) {
    const write = await this.chatMessageDao.change(id.value, (row, deletedBy) => {
      const change = decide(ChatMessageMapper.toDomain(row), deletedBy ? new UserId(deletedBy) : null);
      return {
        change,
        edit: change.edit && ChatMessageEditMapper.toPersistence(change.edit),
        event: change.event && ChatMessageEventMapper.toPersistence(change.event),
        message: ChatMessageMapper.toPersistence(change.message)
      };
    });
    if (!write) {
      throw new ChatError('chat.message.not_found');
    }
    return write.change;
  }

  async findById(id: ChatMessageId) {
    const row = await this.chatMessageDao.findById(id.value);
    if (!row) {
      return null;
    }
    return ChatMessageMapper.toDomain(row);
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
}
