import { describe, expect, it } from 'bun:test';

import { Follow } from '@/modules/follows/domain/entities/Follow';
import { FollowId } from '@/modules/follows/domain/value-objects/FollowId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

describe('Follow', () => {
  it('does not let a user follow themselves', () => {
    const user = new UserId();

    expect(() => new Follow(new FollowId(), user, new UserId(user.value), new Date(), null)).toThrow(
      expect.objectContaining({ code: 'follow.self' })
    );
  });
});
