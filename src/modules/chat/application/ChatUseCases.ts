import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type GetGlobalUserPermission } from '@/modules/authorization/application/use-cases/GetGlobalUserPermission';
import { type GetStreamerUserPermission } from '@/modules/authorization/application/use-cases/GetStreamerUserPermission';

import { ChatAccessPolicy } from './ChatAccessPolicy';
import { EditChatMessage } from './usecases/EditChatMessage';
import { ListRecentChatMessages } from './usecases/ListRecentChatMessages';
import { RemoveChatMessage } from './usecases/RemoveChatMessage';
import { RestoreChatMessage } from './usecases/RestoreChatMessage';
import { SendChatMessage } from './usecases/SendChatMessage';

export class ChatUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly getGlobalUserPermission: GetGlobalUserPermission,
    private readonly getStreamerUserPermission: GetStreamerUserPermission
  ) {}

  private access() {
    return new ChatAccessPolicy(
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.getGlobalUserPermission,
      this.getStreamerUserPermission
    );
  }

  editChatMessage() {
    return new EditChatMessage(
      this.access(),
      this.repositories.chatMessageRepository(),
      this.repositories.chatMessageEditRepository()
    );
  }

  listRecentChatMessages() {
    return new ListRecentChatMessages(this.repositories.chatMessageRepository());
  }

  removeChatMessage() {
    return new RemoveChatMessage(this.access(), this.repositories.chatMessageRepository());
  }

  restoreChatMessage() {
    return new RestoreChatMessage(this.access(), this.repositories.chatMessageRepository());
  }

  sendChatMessage() {
    return new SendChatMessage(this.access(), this.repositories.chatMessageRepository());
  }
}
