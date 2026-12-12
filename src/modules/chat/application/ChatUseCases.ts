import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';

import { EditChatMessage } from './usecases/EditChatMessage';
import { ListRecentChatMessages } from './usecases/ListRecentChatMessages';
import { SendChatMessage } from './usecases/SendChatMessage';

export class ChatUseCases {
  constructor(private readonly repositories: IRepositoryFactory) {}

  editChatMessage() {
    return new EditChatMessage(
      this.repositories.chatMessageRepository(),
      this.repositories.chatMessageEditRepository(),
      this.repositories.streamRepository()
    );
  }

  listRecentChatMessages() {
    return new ListRecentChatMessages(this.repositories.chatMessageRepository());
  }

  sendChatMessage() {
    return new SendChatMessage(this.repositories.chatMessageRepository(), this.repositories.streamRepository());
  }
}
