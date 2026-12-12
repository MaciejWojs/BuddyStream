import { describe, expect, it } from 'bun:test';

import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { appTest } from '../../appTestContext';

describe('CreateChannel', () => {
  it('creates a channel without an IVS binding', async () => {
    const { channels, createChannel } = appTest();
    const ownerId = new UserId();

    const created = await createChannel.execute(ownerId);

    expect(created.ownerId.value).toBe(ownerId.value);
    expect(created.ivs).toBeNull();
    expect((await channels.findById(created.id))?.ownerId.value).toBe(ownerId.value);
    expect((await channels.findByOwnerId(ownerId))?.id.value).toBe(created.id.value);
  });

  it('rejects a second channel for the same owner', async () => {
    const { createChannel } = appTest();
    const ownerId = new UserId();
    await createChannel.execute(ownerId);

    await expect(createChannel.execute(ownerId)).rejects.toEqual(
      expect.objectContaining({ code: 'channel.already_exists', message: 'Channel already exists' })
    );
  });
});
