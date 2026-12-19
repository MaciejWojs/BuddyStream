import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { userEvents } from '@/infrastructure/sse/UserEvents';
import { AuthUseCases } from '@/modules/auth/application/AuthUseCases';
import { AuthorizationUseCases } from '@/modules/authorization/application/AuthorizationUseCases';
import { ChannelUseCases } from '@/modules/channels/application/ChannelUseCases';
import { ChatUseCases } from '@/modules/chat/application/ChatUseCases';
import { FollowUseCases } from '@/modules/follows/application/FollowUseCases';
import { StreamUseCases } from '@/modules/streams/application/StreamUseCases';
import { UserUseCases } from '@/modules/users/application/UserUseCases';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

export class UseCaseFactory {
  readonly auth: AuthUseCases;

  readonly authorization: AuthorizationUseCases;

  readonly channels: ChannelUseCases;

  readonly chat: ChatUseCases;

  readonly follows: FollowUseCases;

  readonly streams: StreamUseCases;

  readonly users: UserUseCases;

  constructor(repositories: IRepositoryFactory, events: IDomainEvents) {
    this.auth = new AuthUseCases(repositories, events);
    this.authorization = new AuthorizationUseCases(repositories);
    this.channels = new ChannelUseCases(repositories);
    this.chat = new ChatUseCases(
      repositories,
      events,
      this.authorization.getGlobalUserPermission(),
      this.authorization.getStreamerUserPermission()
    );
    this.follows = new FollowUseCases(repositories);
    this.streams = new StreamUseCases(repositories, userEvents);
    this.users = new UserUseCases(repositories);
  }
}
