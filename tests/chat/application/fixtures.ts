import { ChatMessageBody } from '@/modules/chat/domain/value-objects/ChatMessageBody';
import { IvsStreamId } from '@/modules/streams/domain/value-objects/IvsStreamId';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';

import { appTest } from '../../appTestContext';
import { account } from '../../authorization/application/fixtures';

/** One message by `author` in a live stream of `owner`. */
export async function liveMessage() {
  const context = appTest();
  const owner = account('ada', 'ada@example.com');
  const author = account('bob', 'bob@example.com');
  await context.repositories.userRepository().save(owner);
  await context.repositories.userRepository().save(author);
  const channel = await context.createChannel.execute(owner.userId);
  const created = await context.createStream.execute(
    owner.userId,
    channel.id,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa')
  );
  const stream = await context.markStreamLive.execute(
    created.id,
    new Date('2026-01-01T00:00:00.000Z'),
    new IvsStreamId('st-1a2b3c')
  );
  const sent = await context.sendChatMessage.execute(author.userId, stream.id, new ChatMessageBody('Pierwsza'));
  return { ...context, author, owner, sent, stream };
}
