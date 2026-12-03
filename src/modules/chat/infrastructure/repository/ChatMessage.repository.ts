import { ChatMessageMapper } from '@/shared/mappers/ChatMessageMapper';

import { ChatMessage } from '../../domain/entities/ChatMessage';
import { ChatMessageEdit } from '../../domain/entities/ChatMessageEdit';
import { IChatMessageRepository } from '../../domain/repositories/IChatMessage.repository';
import { ChatMessageEditId } from '../../domain/value-objects/ChatMessageEditId';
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

  async findEditById(id: ChatMessageEditId) {
    const row = await this.chatMessageDao.findEditById(id.value);
    if (!row) {
      return null;
    }
    return ChatMessageMapper.editToDomain(row);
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

  async saveEdit(message: ChatMessage, edit: ChatMessageEdit) {
    await this.save(message);
    await this.chatMessageDao.createEdit(ChatMessageMapper.editToPersistence(edit));
  }
}
