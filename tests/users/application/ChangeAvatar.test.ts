import { describe, expect, it } from 'bun:test';

import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';
import { imageObjectKey } from '@/shared/media/encodeImage';

import { appTest } from '../../appTestContext';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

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
    const { users, media, changeAvatar } = appTest();
    const user = account();
    await users.save(user);

    const updated = await changeAvatar.execute(user.userId, PNG);

    expect(updated.avatarKey?.startsWith(`avatars/${user.userId.value}/`)).toBe(true);
    expect(updated.avatarKey?.endsWith('.png')).toBe(false);
    expect(updated.avatarPlaceholder?.startsWith('data:image/')).toBe(true);
    const png = media.get(imageObjectKey(updated.avatarKey ?? '', 'png'));
    const webp = media.get(imageObjectKey(updated.avatarKey ?? '', 'webp'));
    expect(png?.[0]).toBe(0x89);
    expect(webp?.[0]).toBe(0x52);
    expect(media.size).toBe(2);
    expect((await users.findById(user.userId))?.avatarKey).toBe(updated.avatarKey);
    expect((await users.findById(user.userId))?.avatarPlaceholder).toBe(updated.avatarPlaceholder);
  });

  it('keeps a username changed while the image was uploading', async () => {
    const { users, media, changeAvatar, changeUsername } = appTest();
    const user = account();
    await users.save(user);
    const upload = media.upload.bind(media);
    media.upload = async (write) => {
      await changeUsername.execute(user.userId, new Username('grace'));
      return upload(write);
    };

    await changeAvatar.execute(user.userId, PNG);

    const saved = await users.findById(user.userId);
    expect(saved?.username.value).toBe('grace');
    expect(saved?.avatarKey).not.toBeNull();
  });

  it('leaves the user unchanged when the bytes are not an image', async () => {
    const { users, media, changeAvatar } = appTest();
    const user = account();
    await users.save(user);

    await expect(changeAvatar.execute(user.userId, new TextEncoder().encode('not an image'))).rejects.toEqual(
      expect.objectContaining({ code: 'user.avatar.invalid', message: 'Invalid avatar image' })
    );
    expect((await users.findById(user.userId))?.avatarKey).toBeNull();
    expect(media.size).toBe(0);
  });

  it('rejects a missing user before uploading', async () => {
    const { media, changeAvatar } = appTest();

    await expect(changeAvatar.execute(new UserId(), PNG)).rejects.toEqual(
      expect.objectContaining({ code: 'user.not_found' })
    );
    expect(media.size).toBe(0);
  });
});
