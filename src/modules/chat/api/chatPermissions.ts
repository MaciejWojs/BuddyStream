import { type DomainEvents } from '@/infrastructure/events/DomainEvents';
import { type SocketServer } from '@/infrastructure/ws/SocketServer';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { type GetChatAccess } from '../application/usecases/GetChatAccess';
import { type chatOutgoingEvents } from './chat.events';
import { chatClientError } from './chatClientError';

type ChatSockets = Pick<SocketServer<never, typeof chatOutgoingEvents>, 'emitToUser' | 'usersByRoom'>;

/** Tells somebody whose roles have changed what they may do now in the chats that they have open. */
export function announceChatPermissions(
  events: DomainEvents,
  sockets: ChatSockets,
  getChatAccess: Pick<GetChatAccess, 'execute'>
) {
  const announce = async (streamId: string, userId: UserId) => {
    try {
      const { canBlock, canDelete, canRestore } = await getChatAccess.execute(new StreamId(streamId), userId);
      const permissions = { canBlock, canDelete, canRestore, streamId };
      sockets.emitToUser(userId.value, streamRoom(streamId), 'chat.permissions.changed', permissions);
    } catch (error) {
      // The stream may have just ended.
      if (!chatClientError(error)) {
        console.error(error);
      }
    }
  };

  const announceAll = async (userId: UserId) => {
    const open = [...sockets.usersByRoom(streamRoom(''))].filter(([, users]) => users.has(userId.value));
    await Promise.all(open.map(([streamId]) => announce(streamId, userId)));
  };

  // One change at a time. Otherwise an older answer could come last, when somebody is added and removed at once.
  let last = Promise.resolve();
  events.onEveryInstance('authorization.roles.changed', ({ userId }) => {
    last = last.then(() => announceAll(userId));
    return last;
  });
}
