import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { AlertUseCases } from '@/modules/alerts/application/AlertUseCases';
import { AuthUseCases } from '@/modules/auth/application/AuthUseCases';
import { AuthorizationUseCases } from '@/modules/authorization/application/AuthorizationUseCases';
import { ChannelUseCases } from '@/modules/channels/application/ChannelUseCases';
import { ChatUseCases } from '@/modules/chat/application/ChatUseCases';
import { DiscoveryUseCases } from '@/modules/discovery/application/DiscoveryUseCases';
import { FollowUseCases } from '@/modules/follows/application/FollowUseCases';
import { NotificationUseCases } from '@/modules/notifications/application/NotificationUseCases';
import { SettingsUseCases } from '@/modules/settings/application/SettingsUseCases';
import { StatisticsUseCases } from '@/modules/statistics/application/StatisticsUseCases';
import { StreamUseCases } from '@/modules/streams/application/StreamUseCases';
import { UserUseCases } from '@/modules/users/application/UserUseCases';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';

export class UseCaseFactory {
  readonly alerts: AlertUseCases;

  readonly auth: AuthUseCases;

  readonly authorization: AuthorizationUseCases;

  readonly channels: ChannelUseCases;

  readonly chat: ChatUseCases;

  readonly discovery: DiscoveryUseCases;

  readonly follows: FollowUseCases;

  readonly notifications: NotificationUseCases;

  readonly settings: SettingsUseCases;

  readonly statistics: StatisticsUseCases;

  readonly streams: StreamUseCases;

  readonly users: UserUseCases;

  constructor(repositories: IRepositoryFactory, events: IDomainEvents) {
    this.alerts = new AlertUseCases(repositories, events);
    this.auth = new AuthUseCases(repositories, events);
    this.authorization = new AuthorizationUseCases(repositories, events);
    this.channels = new ChannelUseCases(repositories);
    this.chat = new ChatUseCases(
      repositories,
      events,
      this.authorization.getGlobalUserPermission(),
      this.authorization.getStreamerUserPermission()
    );
    this.discovery = new DiscoveryUseCases(repositories);
    this.follows = new FollowUseCases(repositories, events);
    this.notifications = new NotificationUseCases(repositories);
    this.settings = new SettingsUseCases(repositories);
    this.statistics = new StatisticsUseCases(repositories);
    this.streams = new StreamUseCases(repositories, events, this.authorization.requireGlobalPermission());
    this.users = new UserUseCases(
      repositories,
      events,
      this.authorization.requireGlobalPermission(),
      this.streams.takeOffAir()
    );
  }
}
