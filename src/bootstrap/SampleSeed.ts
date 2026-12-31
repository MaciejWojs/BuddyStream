import { type IRepositoryFactory } from '@/infrastructure/factories/IRepositoryFactory';
import { UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { Channel } from '@/modules/channels/domain/entities/Channel';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChatMessage } from '@/modules/chat/domain/entities/ChatMessage';
import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { ChatMessageId } from '@/modules/chat/domain/value-objects/ChatMessageId';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { type User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { Username } from '@/modules/users/domain/value-objects/Username';

import { messages, streamers, viewers } from './sampleData';

const HOUR_MS = 60 * 60 * 1_000;
const DAY_MS = 24 * HOUR_MS;
const BETWEEN_MESSAGES_MS = 40_000;

/** Accounts, streams and chats to look at. All accounts have the same password. Needs the roles. */
export class SampleSeed {
  constructor(private readonly repositories: IRepositoryFactory) {}

  /** Everything or nothing. Tells whether it has added the data, `false` when they are already there. */
  async execute(rawPassword: string) {
    const password = await Password.create(rawPassword);
    return this.repositories.transaction(async (repositories) => {
      if (await repositories.userRepository().findByUsername(new Username(streamers[0]!.username))) {
        return false;
      }
      await this.save(repositories, password);
      return true;
    });
  }

  private async save(repositories: IRepositoryFactory, password: Password) {
    // Nobody is connected to the process of the seed, so nobody has to hear about it.
    const { auth, authorization, follows } = new UseCaseFactory(repositories, { publish: () => Promise.resolve() });
    const register = (username: string) =>
      auth.registerUser().execute(new Email(`${username}@example.com`), password, new Username(username));

    const audience: User[] = [];
    for (const username of viewers) {
      audience.push(await register(username));
    }

    const now = Date.now();
    for (const [index, { live, past, username }] of streamers.entries()) {
      const owner = await register(username);
      // Without IVS, also when it is configured: the seed must not create paid resources.
      const channel = Channel.create(new ChannelId(), owner.userId, null);
      await repositories.channelRepository().save(channel);

      // Each streamer has fewer followers than the one before.
      const fans = audience.slice(index);
      for (const fan of fans) {
        await follows.followUser().execute(fan.userId, owner.userId);
      }
      await authorization.addModerator().execute(owner.userId, fans[0]!.username);

      for (const { daysAgo, hours, ...about } of past) {
        const startedAt = new Date(now - daysAgo * DAY_MS);
        const stream = streamOf(channel, about, startedAt).markEnded(new Date(startedAt.getTime() + hours * HOUR_MS));
        await repositories.streamRepository().save(stream);
        await this.saveChat(repositories, stream, fans, startedAt);
      }
      if (live) {
        const stream = streamOf(channel, live, new Date(now - HOUR_MS));
        await repositories.streamRepository().save(stream);
        await this.saveChat(repositories, stream, fans, new Date(now - messages.length * BETWEEN_MESSAGES_MS));
      }
    }
  }

  private async saveChat(repositories: IRepositoryFactory, stream: Stream, authors: User[], from: Date) {
    for (const [index, body] of messages.entries()) {
      const author = authors[index % authors.length]!;
      const createdAt = new Date(from.getTime() + index * BETWEEN_MESSAGES_MS);
      await repositories
        .chatMessageRepository()
        .add(
          new ChatMessage(
            new ChatMessageId(),
            stream.id,
            author.userId,
            new ChatMessageBody(body),
            null,
            createdAt,
            null
          )
        );
    }
  }
}

function streamOf(channel: Channel, about: { description: string; title: string }, startedAt: Date) {
  const stream = Stream.create(channel.id, new StreamTitle(about.title), new StreamDescription(about.description));
  return stream.markLive(startedAt, new IvsStreamId(`sample-${stream.id.value}`)).publish(startedAt);
}
