import { ChatMessageEditMapper } from '@/shared/mappers/ChatMessageEditMapper';

import { ChatMessageEdit } from '../../domain/entities/ChatMessageEdit';
import { IChatMessageEditRepository } from '../../domain/repositories/IChatMessageEdit.repository';
import { ChatMessageEditId } from '../../domain/value-objects/ChatMessageEditId';
import { IChatMessageEditDao } from '../dao/IChatMessageEdit.dao';

export class ChatMessageEditRepository implements IChatMessageEditRepository {
  constructor(private readonly chatMessageEditDao: IChatMessageEditDao) {
    this.chatMessageEditDao = chatMessageEditDao;
  }

  async findById(id: ChatMessageEditId) {
    const row = await this.chatMessageEditDao.findById(id.value);
    if (!row) {
      return null;
    }
    return ChatMessageEditMapper.toDomain(row);
  }

  async save(edit: ChatMessageEdit) {
    await this.chatMessageEditDao.create(ChatMessageEditMapper.toPersistence(edit));
  }
}
