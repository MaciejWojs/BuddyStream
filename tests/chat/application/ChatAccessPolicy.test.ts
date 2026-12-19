import { describe, expect, it } from 'bun:test';

import { GetGlobalUserPermission } from '@/modules/authorization/application/use-cases/GetGlobalUserPermission';
import { GetStreamerUserPermission } from '@/modules/authorization/application/use-cases/GetStreamerUserPermission';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { ChatAccessPolicy } from '@/modules/chat/application/ChatAccessPolicy';
import { Stream } from '@/modules/streams/domain/entities/Stream';
import { StreamDescription } from '@/modules/streams/domain/value-objects/StreamDescription';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { StreamPeriod } from '@/modules/streams/domain/value-objects/StreamPeriod';
import { StreamStatus } from '@/modules/streams/domain/value-objects/StreamStatus';
import { StreamTitle } from '@/modules/streams/domain/value-objects/StreamTitle';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { account, globalRole, permission } from '../../authorization/application/fixtures';
import { liveMessage, moderatorWith } from './fixtures';

const error = (code: string) => expect.objectContaining({ code });

async function setup() {
  const context = await liveMessage();
  const policy = new ChatAccessPolicy(
    context.streams,
    context.channels,
    context.getGlobalUserPermission,
    context.getStreamerUserPermission
  );
  return { ...context, policy };
}

/** A user with a global role that holds only the given permissions. */
async function globalUserWith(codes: string[], context: Awaited<ReturnType<typeof setup>>) {
  const { assignGlobalRole, grantGlobalRolePermission, repositories } = context;
  const user = account('admin', 'admin@example.com');
  const role = globalRole('admin', 'platform_admin');
  await repositories.userRepository().save(user);
  await repositories.globalRoleRepository().save(role);
  for (const code of codes) {
    const granted = permission(code);
    await repositories.permissionRepository().save(granted);
    await grantGlobalRolePermission.execute(role.id, granted.id);
  }
  await assignGlobalRole.execute(user.userId, role.id);
  return user;
}

function streamOf(channelId: ChannelId, status: 'live' | 'ready') {
  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const startedAt = status === 'live' ? createdAt : null;
  return new Stream(
    new StreamId(),
    channelId,
    new StreamTitle('Wieczór'),
    new StreamDescription('Rozmowa'),
    new StreamStatus(status),
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    StreamPeriod.create(startedAt, null),
    createdAt,
    null
  );
}

describe('ChatAccessPolicy', () => {
  describe('allows', () => {
    it('lets the channel owner moderate without asking for a permission', async () => {
      const { owner, streams, channels } = await setup();
      const refuse = () => Promise.reject(new Error('a permission was looked up'));
      const policy = new ChatAccessPolicy(
        streams,
        channels,
        { execute: refuse } as unknown as GetGlobalUserPermission,
        { execute: refuse } as unknown as GetStreamerUserPermission
      );

      expect(await policy.allows(owner.userId, owner.userId, 'chat.block')).toBe(true);
    });

    it('refuses a viewer without a role', async () => {
      const { author, owner, policy } = await setup();

      expect(await policy.allows(author.userId, owner.userId, 'chat.delete')).toBe(false);
      expect(await policy.allows(new UserId(), owner.userId, 'chat.delete')).toBe(false);
    });

    it('lets a moderator of the channel use the permissions of their role and no other', async () => {
      const context = await setup();
      const { owner, policy } = context;
      const moderator = await moderatorWith(['chat.delete'], context);

      expect(await policy.allows(moderator.userId, owner.userId, 'chat.delete')).toBe(true);
      expect(await policy.allows(moderator.userId, owner.userId, 'chat.block')).toBe(false);
    });

    it('does not let a moderator of one channel moderate another', async () => {
      const context = await setup();
      const { author, policy } = context;
      const moderator = await moderatorWith(['chat.delete'], context);

      expect(await policy.allows(moderator.userId, author.userId, 'chat.delete')).toBe(false);
    });

    it('lets a global role moderate every channel', async () => {
      const context = await setup();
      const { author, owner, policy } = context;
      const admin = await globalUserWith(['chat.block'], context);

      expect(await policy.allows(admin.userId, owner.userId, 'chat.block')).toBe(true);
      expect(await policy.allows(admin.userId, author.userId, 'chat.block')).toBe(true);
    });

    it('refuses a global role without the permission', async () => {
      const context = await setup();
      const { owner, policy } = context;
      const admin = await globalUserWith(['user.manage'], context);

      expect(await policy.allows(admin.userId, owner.userId, 'chat.block')).toBe(false);
    });
  });

  describe('authorize', () => {
    it('passes when the permission is granted', async () => {
      const { owner, policy } = await setup();

      expect(await policy.authorize(owner.userId, owner.userId, 'chat.delete')).toBeUndefined();
    });

    it('throws permission.denied when it is not', async () => {
      const { author, owner, policy } = await setup();

      await expect(policy.authorize(author.userId, owner.userId, 'chat.delete')).rejects.toEqual(
        error('permission.denied')
      );
    });
  });

  describe('channelOwner', () => {
    it('returns the owner of the channel, live or not', async () => {
      const { owner, policy, stream } = await setup();

      expect(await policy.channelOwner(stream.channelId)).toEqual(owner.userId);
    });

    it('rejects a channel that does not exist', async () => {
      const { policy } = await setup();

      await expect(policy.channelOwner(new ChannelId())).rejects.toEqual(error('chat.channel.not_found'));
    });
  });

  describe('liveStream', () => {
    it('returns a live stream', async () => {
      const { policy, stream } = await setup();

      expect((await policy.liveStream(stream.id)).id).toEqual(stream.id);
    });

    it('rejects a stream that does not exist', async () => {
      const { policy } = await setup();

      await expect(policy.liveStream(new StreamId())).rejects.toEqual(error('chat.stream.not_found'));
    });

    it('rejects a stream that is not live', async () => {
      const { policy, streams } = await setup();
      // Another channel: this one already has its live stream, and a channel has one active stream at a time.
      const ready = streamOf(new ChannelId(), 'ready');
      await streams.save(ready);

      await expect(policy.liveStream(ready.id)).rejects.toEqual(error('chat.stream.not_live'));
    });
  });

  describe('moderatedStream', () => {
    it('returns the stream with the owner of its channel', async () => {
      const { owner, policy, stream } = await setup();

      const moderated = await policy.moderatedStream(stream.id);

      expect(moderated.ownerId).toEqual(owner.userId);
      expect(moderated.stream.id).toEqual(stream.id);
    });

    it('checks that the stream is live before it looks up the channel', async () => {
      const { policy } = await setup();

      await expect(policy.moderatedStream(new StreamId())).rejects.toEqual(error('chat.stream.not_found'));
    });

    it('rejects a live stream whose channel is gone', async () => {
      const { policy, streams } = await setup();
      const orphan = streamOf(new ChannelId(), 'live');
      await streams.save(orphan);

      await expect(policy.moderatedStream(orphan.id)).rejects.toEqual(error('chat.stream.not_found'));
    });
  });
});
