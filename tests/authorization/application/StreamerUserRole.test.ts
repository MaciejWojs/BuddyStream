import { describe, expect, it } from 'bun:test';

import { StreamerRoleId } from '@/modules/authorization/domain/value-objects/roles/StreamerRoleId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, streamerRole } from './fixtures';

describe('AssignStreamerRole', () => {
  it('assigns two roles at one streamer and rejects the same triple again', async () => {
    const { repositories, assignStreamerRole } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const member = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    const editor = streamerRole('editor', 'editor');
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(member);
    await repositories.streamerRoleRepository().save(moderator);
    await repositories.streamerRoleRepository().save(editor);

    await assignStreamerRole.execute(streamer.userId, member.userId, moderator.id);
    await assignStreamerRole.execute(streamer.userId, member.userId, editor.id);

    await expect(assignStreamerRole.execute(streamer.userId, member.userId, moderator.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.already_exists', message: 'Role already assigned' })
    );
  });

  it('rejects a streamer assigning a role to themselves', async () => {
    const { assignStreamerRole } = appTest();
    const streamerId = new UserId();

    await expect(assignStreamerRole.execute(streamerId, streamerId, new StreamerRoleId())).rejects.toEqual(
      expect.objectContaining({
        code: 'role.streamer.self',
        message: 'Streamer cannot receive their own role'
      })
    );
  });

  it('rejects a missing streamer', async () => {
    const { repositories, assignStreamerRole } = appTest();
    const member = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    await repositories.userRepository().save(member);
    await repositories.streamerRoleRepository().save(moderator);

    await expect(assignStreamerRole.execute(new UserId(), member.userId, moderator.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.streamer_not_found', message: 'Streamer not found' })
    );
  });

  it('rejects a missing user', async () => {
    const { repositories, assignStreamerRole } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    await repositories.userRepository().save(streamer);
    await repositories.streamerRoleRepository().save(moderator);

    await expect(assignStreamerRole.execute(streamer.userId, new UserId(), moderator.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.user_not_found', message: 'User not found' })
    );
  });

  it('rejects a missing streamer role', async () => {
    const { repositories, assignStreamerRole } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const member = account('bob', 'bob@example.com');
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(member);

    await expect(assignStreamerRole.execute(streamer.userId, member.userId, new StreamerRoleId())).rejects.toEqual(
      expect.objectContaining({ code: 'role.streamer.not_found', message: 'Streamer role not found' })
    );
  });
});

describe('RevokeStreamerRole', () => {
  it('removes the assignment so it can be given again', async () => {
    const { repositories, assignStreamerRole, revokeStreamerRole } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const member = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(member);
    await repositories.streamerRoleRepository().save(moderator);
    await assignStreamerRole.execute(streamer.userId, member.userId, moderator.id);

    const roles = repositories.streamerUserRoleRepository();
    await revokeStreamerRole.execute(streamer.userId, member.userId, moderator.id);
    expect(await roles.listRoleIds(streamer.userId, member.userId)).toEqual([]);
    await assignStreamerRole.execute(streamer.userId, member.userId, moderator.id);
    expect(await roles.listRoleIds(streamer.userId, member.userId)).toEqual([moderator.id]);
  });

  it('rejects revocation when the role was not assigned', async () => {
    const { repositories, revokeStreamerRole } = appTest();
    const streamer = account('ada', 'ada@example.com');
    const member = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(member);
    await repositories.streamerRoleRepository().save(moderator);

    await expect(revokeStreamerRole.execute(streamer.userId, member.userId, moderator.id)).rejects.toEqual(
      expect.objectContaining({ code: 'role.assignment.not_found', message: 'Role assignment not found' })
    );
  });

  it('rejects a streamer revoking a role from themselves', async () => {
    const { revokeStreamerRole } = appTest();
    const streamerId = new UserId();

    await expect(revokeStreamerRole.execute(streamerId, streamerId, new StreamerRoleId())).rejects.toEqual(
      expect.objectContaining({
        code: 'role.streamer.self',
        message: 'Streamer cannot receive their own role'
      })
    );
  });
});
