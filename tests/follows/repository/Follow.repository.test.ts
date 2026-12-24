import { describe, expect, it } from 'bun:test';

import { Follow } from '@/modules/follows/domain/entities/Follow';
import { FollowId } from '@/modules/follows/domain/value-objects/FollowId';
import { FollowRepository } from '@/modules/follows/infrastructure/repository/Follow.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { FollowDaoTest } from '../dao/Follow.dao.test';

function repository() {
  return new FollowRepository(new FollowDaoTest());
}

function follow(followerId = new UserId(), followeeId = new UserId()) {
  return new Follow(new FollowId(), followerId, followeeId, new Date('2026-01-01T00:00:00.000Z'), null);
}

describe('FollowRepository', () => {
  it('returns null when the follow does not exist', async () => {
    const follows = repository();
    const missing = follow();

    expect(await follows.findById(missing.id)).toBeNull();
    expect(await follows.findByFollowerIdAndFolloweeId(missing.followerId, missing.followeeId)).toBeNull();
  });

  it('saves a follow and finds the same row by id and by the user pair', async () => {
    const follows = repository();
    const created = follow();

    await follows.save(created);

    const byId = await follows.findById(created.id);
    const byPair = await follows.findByFollowerIdAndFolloweeId(created.followerId, created.followeeId);

    expect(byId?.id.value).toBe(created.id.value);
    expect(byPair?.followerId.value).toBe(created.followerId.value);
    expect(byPair?.followeeId.value).toBe(created.followeeId.value);
    expect(byId?.createdAt.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });

  it('lists who follows a user', async () => {
    const follows = repository();
    const ada = new UserId();
    const [bob, eve] = [new UserId(), new UserId()];
    await follows.save(follow(bob, ada));
    await follows.save(follow(eve, ada));
    await follows.save(follow(ada, bob));

    expect((await follows.findFollowerIds(ada)).map((id) => id.value)).toEqual([bob.value, eve.value]);
  });

  it('treats the reversed pair as a different follow', async () => {
    const follows = repository();
    const followerId = new UserId();
    const followeeId = new UserId();
    await follows.save(follow(followerId, followeeId));

    expect(await follows.findByFollowerIdAndFolloweeId(followeeId, followerId)).toBeNull();
  });

  it('rejects a second follow of the same pair', async () => {
    const follows = repository();
    const followerId = new UserId();
    const followeeId = new UserId();
    await follows.save(follow(followerId, followeeId));

    await expect(follows.save(follow(followerId, followeeId))).rejects.toEqual(
      expect.objectContaining({ code: 'follow.already_exists' })
    );
  });

  it('deletes a follow', async () => {
    const follows = repository();
    const created = follow();
    await follows.save(created);

    await follows.delete(created);

    expect(await follows.findById(created.id)).toBeNull();
    expect(await follows.findByFollowerIdAndFolloweeId(created.followerId, created.followeeId)).toBeNull();
  });
});
