import { describe, expect, it } from 'bun:test';

import { ChangeAvatar } from '@/modules/users/application/ChangeAvatar';
import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Passord';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { UserDaoTest } from '@/modules/users/infrastructure/dao/User.dao.test';
import { UserRepository } from '@/modules/users/infrastructure/repository/User.repository';
import { MediaStorageTest } from '@/shared/media/MediaStorageTest';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

function setup() {
  const users = new UserRepository(new UserDaoTest());
  const media = new MediaStorageTest();
  return { users, media, changeAvatar: new ChangeAvatar(users, media) };
}

function account() {
  return new User(
    new UserId(),
    new Username('ada'),
    new Email('ada@example.com'),
    Password.fromHash('stored-hash'),
    null,
    null,
    new Date('2026-01-01T00:00:00.000Z'),
    null
  );
}

describe('ChangeAvatar', () => {
  it('stores the image and a Bun placeholder together', async () => {
    const { users, media, changeAvatar } = setup();
    const user = account();
    await users.save(user);

    const updated = await changeAvatar.execute(user.userId, { bytes: PNG, contentType: 'image/png' });

    expect(updated.avatarKey?.startsWith(`avatars/${user.userId.value}/`)).toBe(true);
    expect(updated.avatarPlaceholder?.startsWith('data:image/')).toBe(true);
    const stored = media.get(updated.avatarKey ?? '');
    expect(stored?.contentType).toBe('image/png');
    expect(stored?.body).toEqual(PNG);
    expect((await users.findById(user.userId))?.avatarKey).toBe(updated.avatarKey);
    expect((await users.findById(user.userId))?.avatarPlaceholder).toBe(updated.avatarPlaceholder);
  });

  it('leaves the user unchanged when the bytes are not an image', async () => {
    const { users, media, changeAvatar } = setup();
    const user = account();
    await users.save(user);

    await expect(
      changeAvatar.execute(user.userId, { bytes: new TextEncoder().encode('not an image'), contentType: 'image/png' })
    ).rejects.toEqual(expect.objectContaining({ code: 'user.avatar.invalid', message: 'Invalid avatar image' }));
    expect((await users.findById(user.userId))?.avatarKey).toBeNull();
    expect(media.size).toBe(0);
  });

  it('rejects a missing user before uploading', async () => {
    const { media, changeAvatar } = setup();

    await expect(changeAvatar.execute(new UserId(), { bytes: PNG, contentType: 'image/png' })).rejects.toEqual(
      expect.objectContaining({ code: 'user.not_found' })
    );
    expect(media.size).toBe(0);
  });
});
