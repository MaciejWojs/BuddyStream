import { describe, expect, it } from 'bun:test';

import { chatOutgoingEvents } from '@/modules/chat/api/chat.events';
import { announceChatPermissions } from '@/modules/chat/api/chatPermissions';
import { streamRoom } from '@/modules/streams/api/streamRoom';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { type UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, globalRole, permission } from '../../authorization/application/fixtures';
import { liveMessage, moderatorWith } from '../application/fixtures';

const nothing = { canBlock: false, canDelete: false, canRestore: false };

function listen(rooms: Record<string, UserId[]>, getChatAccess = appTest().getChatAccess) {
  const heard: [userId: string, room: string, data: unknown][] = [];
  const sockets = {
    emitToUser(userId: string, room: string, event: keyof typeof chatOutgoingEvents, data: unknown) {
      expect(event).toBe('chat.permissions.changed');
      expect(chatOutgoingEvents[event].safeParse(data).success).toBe(true);
      heard.push([userId, room, data]);
    },
    usersByRoom: () =>
      new Map(Object.entries(rooms).map(([streamId, users]) => [streamId, new Set(users.map(({ value }) => value))]))
  };
  announceChatPermissions(appTest().events, sockets, getChatAccess);
  return heard;
}

async function liveWithModerator() {
  const context = await liveMessage();
  const moderator = await moderatorWith(['chat.delete', 'chat.restore'], context);
  const [roleId] = await context.repositories
    .streamerUserRoleRepository()
    .listRoleIds(context.owner.userId, moderator.userId);
  return { ...context, moderator, roleId: roleId!, streamId: context.stream.id.value };
}

describe('announceChatPermissions', () => {
  it('tells only the user whose role was taken and given back', async () => {
    const { assignStreamerRole, author, moderator, owner, revokeStreamerRole, roleId, streamId } =
      await liveWithModerator();
    const heard = listen({ [streamId]: [author.userId, moderator.userId, owner.userId] });

    await revokeStreamerRole.execute(owner.userId, moderator.userId, roleId);
    await assignStreamerRole.execute(owner.userId, moderator.userId, roleId);

    const target = [moderator.userId.value, streamRoom(streamId)];
    expect(heard).toEqual([
      [...target, { ...nothing, streamId }],
      [...target, { canBlock: false, canDelete: true, canRestore: true, streamId }]
    ] as typeof heard);
  });

  it('tells about a global role, and is silent when nothing has changed', async () => {
    const { author, ...context } = await liveMessage();
    const { assignGlobalRole, grantGlobalRolePermission, repositories, revokeGlobalRole, stream } = context;
    const admin = globalRole('admin', 'platform_admin');
    const chatBlock = permission('chat.block');
    await repositories.globalRoleRepository().save(admin);
    await repositories.permissionRepository().save(chatBlock);
    await grantGlobalRolePermission.execute(admin.id, chatBlock.id);
    const streamId = stream.id.value;
    const heard = listen({ [streamId]: [author.userId] });

    await assignGlobalRole.execute(author.userId, admin.id);
    await expect(assignGlobalRole.execute(author.userId, admin.id)).rejects.toBeDefined();
    await revokeGlobalRole.execute(author.userId, admin.id);

    expect(heard.map(([, , data]) => data)).toEqual([
      { ...nothing, canBlock: true, streamId },
      { ...nothing, streamId }
    ]);
  });

  it('skips a stream that has ended and somebody who has no chat open', async () => {
    const { events, moderator, streamId } = await liveWithModerator();
    const missing = new StreamId().value;
    const heard = listen({ [missing]: [moderator.userId], [streamId]: [moderator.userId] });

    await events.publish('authorization.roles.changed', { userId: moderator.userId });
    await events.publish('authorization.roles.changed', { userId: account('cleo', 'cleo@example.com').userId });

    expect(heard.map(([, room]) => room)).toEqual([streamRoom(streamId)]);
  });

  it('sends the newest permissions last, even when an older read is slower', async () => {
    const { events, moderator, streamId } = await liveWithModerator();
    const answers = [
      Bun.sleep(20).then(() => ({ ...nothing, blockedUntil: null, canDelete: true })),
      Promise.resolve({ ...nothing, blockedUntil: null })
    ];
    const heard = listen({ [streamId]: [moderator.userId] }, { execute: () => answers.shift()! } as never);

    await Promise.all([
      events.publish('authorization.roles.changed', { userId: moderator.userId }),
      events.publish('authorization.roles.changed', { userId: moderator.userId })
    ]);

    expect(heard.map(([, , data]) => data)).toEqual([
      { ...nothing, canDelete: true, streamId },
      { ...nothing, streamId }
    ]);
  });
});
