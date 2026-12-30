import { describe, expect, it } from 'bun:test';

import { User } from '@/modules/users/domain/entities/User';
import { Email } from '@/modules/users/domain/value-objects/Email';
import { Password } from '@/modules/users/domain/value-objects/Password';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { Username } from '@/modules/users/domain/value-objects/Username';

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

/** Only the header, which is all that is read before the refusal. */
function pngHeader(width: number, height: number) {
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000000000000008060000000000000000000000', 'hex');
  png.writeUInt32BE(width, 16);
  png.writeUInt32BE(height, 20);
  png.writeUInt32BE(Bun.hash.crc32(png.subarray(12, 29)), 29);
  return png;
}

async function setup() {
  const { changeAvatar, users } = appTest();
  const user = account();
  await users.save(user);
  return {
    ...appTest(),
    change: (image: Buffer | string = PNG) => changeAvatar.execute(user.userId, new Blob([image])),
    find: async () => (await users.findById(user.userId))!,
    user
  };
}

describe('ChangeAvatar', () => {
  it('changes the avatar when the worker has made its sizes', async () => {
    const { change, events, find, finishImages, imageJobs, media, user } = await setup();
    const processed: unknown[] = [];
    events.on('image.processed', (event) => void processed.push(event));

    await change();
    const { context, source, target, widths } = imageJobs[0]!;
    expect(Buffer.from(media.get(source)!)).toEqual(PNG);
    expect(target).toStartWith(`avatars/${user.userId.value}/`);
    expect(widths).toEqual([64, 256, 512]);
    expect((await find()).avatarKey).toBeNull();

    await finishImages();
    expect(await find()).toMatchObject({ avatarKey: target, avatarPlaceholder: 'data:image/png;base64,' });
    expect(processed).toEqual([{ context, image: { key: target, placeholder: 'data:image/png;base64,' } }]);
  });

  it('keeps the old avatar when the worker cannot read the new one, and says so', async () => {
    const { change, events, find, finishImages } = await setup();
    const processed: unknown[] = [];
    events.on('image.processed', ({ image }) => void processed.push(image));
    await change();
    await finishImages('failed');
    expect((await find()).avatarKey).toBeNull();
    expect(processed).toEqual([null]);
  });

  it('keeps a username changed while the image was processed', async () => {
    const { change, changeUsername, find, finishImages, user } = await setup();
    await change();
    await changeUsername.execute(user.userId, new Username('grace'));
    await finishImages();
    expect((await find()).username.value).toBe('grace');
    expect((await find()).avatarKey).not.toBeNull();
  });

  it('keeps the newer avatar when the older one is ready later', async () => {
    const { change, find, finishImages, imageJobs } = await setup();
    await change();
    await change();
    const newer = imageJobs[1]!.target;
    imageJobs.reverse();
    await finishImages();
    expect((await find()).avatarKey).toBe(newer);
  });

  it.each([
    ['text', 'not an image'],
    ['a small file with a lot of pixels', pngHeader(10_000, 10_000)],
    ['a large file', Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)])]
  ])('refuses %s', async (_name, image) => {
    const { change, imageJobs, media } = await setup();
    await expect(change(image)).rejects.toMatchObject({ code: 'user.avatar.invalid' });
    expect(media.size).toBe(0);
    expect(imageJobs).toEqual([]);
  });

  it('refuses a missing user before the upload', async () => {
    const { changeAvatar, media } = appTest();
    await expect(changeAvatar.execute(new UserId(), new Blob([PNG]))).rejects.toMatchObject({ code: 'user.not_found' });
    expect(media.size).toBe(0);
  });
});
