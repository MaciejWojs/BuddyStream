import { describe, expect, it } from 'bun:test';

import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';
import { account, streamerRole } from './fixtures';

describe('GetStreamerUserRoles', () => {
  it('returns the roles held at that streamer and none at another', async () => {
    const { repositories, assignStreamerRole, getStreamerUserRoles } = appTest();
    const user = account('ada', 'ada@example.com');
    const streamer = account('bob', 'bob@example.com');
    const other = account('cara', 'cara@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    await repositories.userRepository().save(user);
    await repositories.userRepository().save(streamer);
    await repositories.userRepository().save(other);
    await repositories.streamerRoleRepository().save(moderator);
    await assignStreamerRole.execute(streamer.userId, user.userId, moderator.id);

    expect((await getStreamerUserRoles.execute(user.userId, streamer.userId)).map((role) => role.id.value)).toEqual([
      moderator.id.value
    ]);
    expect(await getStreamerUserRoles.execute(user.userId, other.userId)).toEqual([]);
  });

  it('returns no roles for a user who has none', async () => {
    const { getStreamerUserRoles } = appTest();

    expect(await getStreamerUserRoles.execute(new UserId(), new UserId())).toEqual([]);
  });

  it('skips an assignment whose role row is gone', async () => {
    const { repositories, assignStreamerRole, getStreamerUserRoles } = appTest();
    const user = account('ada', 'ada@example.com');
    const streamer = account('bob', 'bob@example.com');
    const moderator = streamerRole('moderator', 'moderator');
    await repositories.userRepository().save(user);
    await repositories.userRepository().save(streamer);
    await repositories.streamerRoleRepository().save(moderator);
    await assignStreamerRole.execute(streamer.userId, user.userId, moderator.id);
    await repositories.streamerRoleRepository().delete(moderator.id);

    expect(await getStreamerUserRoles.execute(user.userId, streamer.userId)).toEqual([]);
  });
});
