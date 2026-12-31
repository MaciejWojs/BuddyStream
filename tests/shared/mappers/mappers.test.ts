import { describe, expect, it } from 'bun:test';

import { randomUUIDv7 } from 'bun';
import { getColumns } from 'drizzle-orm';

import { followers } from '@/infrastructure/db/schema/followers';
import { refreshTokens } from '@/infrastructure/db/schema/refreshTokens';
import { globalRoles } from '@/infrastructure/db/schema/roles-and-permissions/global_roles';
import { permissions } from '@/infrastructure/db/schema/roles-and-permissions/permissions';
import { streamerRoles } from '@/infrastructure/db/schema/roles-and-permissions/streamer_roles';
import { chat } from '@/infrastructure/db/schema/streaming/chat/chat';
import { chatMessageEdits } from '@/infrastructure/db/schema/streaming/chat/chat-message-edits';
import { channels } from '@/infrastructure/db/schema/streaming/core/channels';
import { streams } from '@/infrastructure/db/schema/streaming/core/streams';
import { users } from '@/infrastructure/db/schema/users';
import { RefreshTokenMapper } from '@/modules/auth/infrastructure/mappers/RefreshToken.mapper';
import { GlobalRoleMapper } from '@/modules/authorization/infrastructure/mappers/GlobalRole.mapper';
import { PermissionMapper } from '@/modules/authorization/infrastructure/mappers/Permission.mapper';
import { StreamerRoleMapper } from '@/modules/authorization/infrastructure/mappers/StreamerRole.mapper';
import { ChannelMapper } from '@/modules/channels/infrastructure/mappers/Channel.mapper';
import { ChatMessageMapper } from '@/modules/chat/infrastructure/mappers/ChatMessage.mapper';
import { ChatMessageEditMapper } from '@/modules/chat/infrastructure/mappers/ChatMessageEdit.mapper';
import { FollowMapper } from '@/modules/follows/infrastructure/mappers/Follow.mapper';
import { StreamMapper } from '@/modules/streams/infrastructure/mappers/Stream.mapper';
import { UserMapper } from '@/modules/users/infrastructure/mappers/User.mapper';

const timestamps = {
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  updated_at: new Date('2026-01-02T00:00:00.000Z')
};

const role = { id: randomUUIDv7(), name: 'Moderator', code: 'MODERATOR', description: 'Pilnuje czatu', ...timestamps };

// Every value differs from the others in its row, so a mapper that swaps two fields fails as well.
const user = {
  id: randomUUIDv7(),
  username: 'ada',
  email: 'ada@example.com',
  password_hash: 'stored-hash',
  avatar_key: 'avatars/ada.png',
  avatar_placeholder: 'placeholder',
  blocked_at: new Date('2026-01-03T00:00:00.000Z'),
  ...timestamps
};
const refreshToken = {
  id: randomUUIDv7(),
  user_id: randomUUIDv7(),
  token_hash: 'a'.repeat(64),
  revoked_at: new Date('2026-01-03T00:00:00.000Z'),
  expires_at: new Date('2026-01-08T00:00:00.000Z'),
  ...timestamps
};
const channel = {
  id: randomUUIDv7(),
  owner_id: randomUUIDv7(),
  ivs_arn: 'arn:aws:ivs:eu-central-1:123456789012:channel/Abcd1234',
  ingest_endpoint: 'a1b2c3.global-contribute.live-video.net',
  playback_url: 'https://example.com/playback.m3u8',
  stream_key_encrypted: 'ciphertext',
  publishes_recordings: true,
  publishes_streams: false,
  ...timestamps
};
const stream = {
  id: randomUUIDv7(),
  channel_id: randomUUIDv7(),
  title: 'Wieczór',
  description: 'Rozmowa',
  status: 'ended' as const,
  thumbnail_key: 'thumbnails/1.webp',
  thumbnail_placeholder: 'placeholder',
  likes_count: 12,
  ivs_stream_id: 'st-1a2b3c',
  recording_key: 'recordings/1',
  recording_status: 'ready' as const,
  duration_ms: 3_600_000,
  mediaconvert_job_id: 'job-1',
  started_at: new Date('2026-01-01T10:00:00.000Z'),
  published_at: new Date('2026-01-01T10:05:00.000Z'),
  recording_published_at: null,
  ended_at: new Date('2026-01-01T11:00:00.000Z'),
  ...timestamps
};
const message = {
  id: randomUUIDv7(),
  stream_id: randomUUIDv7(),
  user_id: randomUUIDv7(),
  body: 'Cześć',
  deleted_at: new Date('2026-01-03T00:00:00.000Z'),
  ...timestamps
};
const messageEdit = {
  id: randomUUIDv7(),
  message_id: randomUUIDv7(),
  previous_body: 'Pierwsza',
  edited_by: randomUUIDv7(),
  ...timestamps
};
const follow = { id: randomUUIDv7(), follower_id: randomUUIDv7(), followee_id: randomUUIDv7(), ...timestamps };
const permission = { id: randomUUIDv7(), code: 'CHAT.DELETE', description: 'Usuwa wiadomości', ...timestamps };

const cases = [
  { name: 'User', table: users, row: user, copy: () => UserMapper.toPersistence(UserMapper.toDomain(user)) },
  {
    name: 'RefreshToken',
    table: refreshTokens,
    row: refreshToken,
    copy: () => RefreshTokenMapper.toPersistence(RefreshTokenMapper.toDomain(refreshToken))
  },
  {
    name: 'Channel',
    table: channels,
    row: channel,
    copy: () => ChannelMapper.toPersistence(ChannelMapper.toDomain(channel))
  },
  {
    name: 'Stream',
    table: streams,
    row: stream,
    copy: () => StreamMapper.toPersistence(StreamMapper.toDomain(stream))
  },
  {
    name: 'ChatMessage',
    table: chat,
    row: message,
    copy: () => ChatMessageMapper.toPersistence(ChatMessageMapper.toDomain(message))
  },
  {
    name: 'ChatMessageEdit',
    table: chatMessageEdits,
    row: messageEdit,
    copy: () => ChatMessageEditMapper.toPersistence(ChatMessageEditMapper.toDomain(messageEdit))
  },
  {
    name: 'Follow',
    table: followers,
    row: follow,
    copy: () => FollowMapper.toPersistence(FollowMapper.toDomain(follow))
  },
  {
    name: 'Permission',
    table: permissions,
    row: permission,
    copy: () => PermissionMapper.toPersistence(PermissionMapper.toDomain(permission))
  },
  {
    name: 'GlobalRole',
    table: globalRoles,
    row: role,
    copy: () => GlobalRoleMapper.toPersistence(GlobalRoleMapper.toDomain(role))
  },
  {
    name: 'StreamerRole',
    table: streamerRoles,
    row: role,
    copy: () => StreamerRoleMapper.toPersistence(StreamerRoleMapper.toDomain(role))
  }
];

describe('mappers', () => {
  it.each(cases)('$name keeps every column on the way to the domain and back', ({ table, row, copy }) => {
    expect(Object.keys(row).toSorted()).toEqual(Object.keys(getColumns(table)).toSorted());
    expect(copy()).toEqual(row);
  });

  it('keeps empty stream columns empty and a zero as a zero', () => {
    const empty = {
      ...stream,
      thumbnail_key: null,
      thumbnail_placeholder: null,
      likes_count: 0,
      ivs_stream_id: null,
      recording_key: null,
      recording_status: null,
      duration_ms: 0,
      mediaconvert_job_id: null,
      started_at: null,
      published_at: null,
      recording_published_at: null,
      ended_at: null,
      updated_at: null
    };

    expect(StreamMapper.toPersistence(StreamMapper.toDomain(empty))).toEqual(empty);
  });
});
