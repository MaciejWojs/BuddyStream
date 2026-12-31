import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { type GetGlobalUserPermission } from '@/modules/authorization/application/use-cases/GetGlobalUserPermission';
import { type GetStreamerUserPermission } from '@/modules/authorization/application/use-cases/GetStreamerUserPermission';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatAccessPolicy } from './ChatAccessPolicy';
import { BlockChatUser } from './usecases/BlockChatUser';
import { EditChatMessage } from './usecases/EditChatMessage';
import { FindChatStreamer } from './usecases/FindChatStreamer';
import { FindLiveChat } from './usecases/FindLiveChat';
import { GetChatAccess } from './usecases/GetChatAccess';
import { GetStreamChannel } from './usecases/GetStreamChannel';
import { JoinChat } from './usecases/JoinChat';
import { ListChatBlocks } from './usecases/ListChatBlocks';
import { ListChatModeration } from './usecases/ListChatModeration';
import { ListOverlayMessages } from './usecases/ListOverlayMessages';
import { ListRecentChatMessages } from './usecases/ListRecentChatMessages';
import { ReactToStream } from './usecases/ReactToStream';
import { RemoveChatMessage } from './usecases/RemoveChatMessage';
import { RestoreChatMessage } from './usecases/RestoreChatMessage';
import { SendChatMessage } from './usecases/SendChatMessage';
import { TestChatOverlay } from './usecases/TestChatOverlay';
import { UnblockChatUser } from './usecases/UnblockChatUser';

export class ChatUseCases {
  constructor(
    private readonly repositories: IRepositoryFactory,
    private readonly events: IDomainEvents,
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

  blockChatUser() {
    return new BlockChatUser(
      this.access(),
      this.repositories.chatBlockRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  editChatMessage() {
    return new EditChatMessage(
      this.access(),
      this.repositories.chatMessageRepository(),
      this.repositories.chatBlockRepository(),
      this.events
    );
  }

  findChatStreamer() {
    return new FindChatStreamer(this.getStreamChannel(), this.access());
  }

  getChatAccess() {
    return new GetChatAccess(this.access(), this.repositories.chatBlockRepository());
  }

  getStreamChannel() {
    return new GetStreamChannel(this.repositories.streamRepository());
  }

  joinChat() {
    return new JoinChat(
      this.access(),
      this.getChatAccess(),
      this.listRecentChatMessages(),
      this.repositories.chatReactionRepository()
    );
  }

  listChatBlocks() {
    return new ListChatBlocks(this.access(), this.repositories.chatBlockRepository());
  }

  listChatModeration() {
    return new ListChatModeration(
      this.access(),
      this.repositories.chatBlockRepository(),
      this.repositories.chatMessageRepository(),
      this.repositories.userRepository()
    );
  }

  findLiveChat() {
    return new FindLiveChat(this.repositories.channelRepository(), this.access());
  }

  listOverlayMessages() {
    return new ListOverlayMessages(this.findLiveChat(), this.listRecentChatMessages());
  }

  listRecentChatMessages() {
    return new ListRecentChatMessages(this.repositories.chatMessageRepository(), this.repositories.userRepository());
  }

  reactToStream() {
    return new ReactToStream(this.access(), this.repositories.chatReactionRepository(), this.events);
  }

  removeChatMessage() {
    return new RemoveChatMessage(this.access(), this.repositories.chatMessageRepository(), this.events);
  }

  restoreChatMessage() {
    return new RestoreChatMessage(
      this.access(),
      this.repositories.chatMessageRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  sendChatMessage() {
    return new SendChatMessage(
      this.access(),
      this.repositories.chatMessageRepository(),
      this.repositories.chatBlockRepository(),
      this.repositories.userRepository(),
      this.events
    );
  }

  testChatOverlay() {
    return new TestChatOverlay(this.repositories.userRepository(), this.events);
  }

  unblockChatUser() {
    return new UnblockChatUser(this.access(), this.repositories.chatBlockRepository(), this.events);
  }
}
