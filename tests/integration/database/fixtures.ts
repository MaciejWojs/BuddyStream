import { type DatabaseClient } from '@/infrastructure/db/client';
import { followers } from '@/infrastructure/db/schema/followers';
import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { channels } from '@/infrastructure/db/schema/streaming/core/channels';
import { streams } from '@/infrastructure/db/schema/streaming/core/streams';
import { users } from '@/infrastructure/db/schema/users';

type Row<T> = Partial<T>;

function saved<T>([row]: T[]) {
  if (!row) {
    throw new Error('Nothing was saved');
  }
  return row;
}

export async function saveUser(db: DatabaseClient, username: string, row: Row<typeof users.$inferInsert> = {}) {
  const user = { email: `${username}@example.com`, password_hash: 'hash', username, ...row };
  return saved(await db.insert(users).values(user).returning());
}

export async function saveChannel(db: DatabaseClient, ownerId: string) {
  return saved(await db.insert(channels).values({ owner_id: ownerId }).returning());
}

export async function saveStream(db: DatabaseClient, channelId: string, row: Row<typeof streams.$inferInsert> = {}) {
  return saved(
    await db
      .insert(streams)
      .values({ channel_id: channelId, ...row })
      .returning()
  );
}

export async function saveMessage(
  db: DatabaseClient,
  streamId: string,
  userId: string,
  row: Row<typeof chat.$inferInsert> = {}
) {
  return saved(
    await db
      .insert(chat)
      .values({ body: 'hello', stream_id: streamId, user_id: userId, ...row })
      .returning()
  );
}

export async function follow(db: DatabaseClient, followerId: string, followeeId: string) {
  await db.insert(followers).values({ followee_id: followeeId, follower_id: followerId });
}

/** A user with a channel and a live stream that everybody can watch. */
export async function saveLive(db: DatabaseClient, username: string, row: Row<typeof streams.$inferInsert> = {}) {
  const owner = await saveUser(db, username);
  const channel = await saveChannel(db, owner.id);
  const now = new Date();
  const stream = await saveStream(db, channel.id, { published_at: now, started_at: now, status: 'live', ...row });
  return { channel, owner, stream };
}
