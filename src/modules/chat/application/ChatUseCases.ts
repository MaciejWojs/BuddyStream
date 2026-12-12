import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type GetGlobalUserPermission } from '@/modules/authorization/application/use-cases/GetGlobalUserPermission';
import { type GetStreamerUserPermission } from '@/modules/authorization/application/use-cases/GetStreamerUserPermission';

import { EditChatMessage } from './usecases/EditChatMessage';
import { ListRecentChatMessages } from './usecases/ListRecentChatMessages';
import { RemoveChatMessage } from './usecases/RemoveChatMessage';
import { SendChatMessage } from './usecases/SendChatMessage';

export class ChatUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly getGlobalUserPermission: GetGlobalUserPermission,
    private readonly getStreamerUserPermission: GetStreamerUserPermission
  ) {}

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

  removeChatMessage() {
    return new RemoveChatMessage(
      this.repositories.chatMessageRepository(),
      this.repositories.streamRepository(),
      this.repositories.channelRepository(),
      this.getGlobalUserPermission,
      this.getStreamerUserPermission
    );
  }

  sendChatMessage() {
    return new SendChatMessage(this.repositories.chatMessageRepository(), this.repositories.streamRepository());
  }
}
