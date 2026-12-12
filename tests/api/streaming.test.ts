import { describe, expect, it } from 'bun:test';

import { $, OpenAPIHono } from '@hono/zod-openapi';
import { hc } from 'hono/client';
import { sign } from 'hono/jwt';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EnvProvider } from '@/config/runtime/EnvProvider';
import { createChannelsRouter } from '@/modules/channels/api/channels.routes';
import { ChannelDaoTest } from '@/modules/channels/infrastructure/dao/Channel.dao.test';
import { ChannelRepository } from '@/modules/channels/infrastructure/repository/Channel.repository';
import { createChannelStreamsRouter, createStreamsRouter } from '@/modules/streams/api/streams.routes';
import { StreamDaoTest } from '@/modules/streams/infrastructure/dao/Stream.dao.test';
import { StreamRepository } from '@/modules/streams/infrastructure/repository/Stream.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { injectJwtPayload } from '@/shared/api/middleware/injectJwtPayload';
import { MediaStorageTest } from '@/shared/media/MediaStorageTest';
import { ENV } from '@/shared/types/HonoENV';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const MAX_TEXT_LENGTH = APP_CONFIG.database.limits.streams.max_title_length;

function streamingApp() {
  const channels = new ChannelRepository(new ChannelDaoTest());
  const streams = new StreamRepository(new StreamDaoTest());
  const media = new MediaStorageTest();
  const app = $(new OpenAPIHono<ENV>().basePath(APP_CONFIG.http.basePath).use('*', injectJwtPayload))
    .route('/channels', createChannelsRouter(channels))
    .route('/channels', createChannelStreamsRouter(channels, streams))
    .route('/streams', createStreamsRouter(channels, streams, media));
  const client = hc<typeof app>('http://localhost', { fetch: app.request });
  return { client, media };
}

async function accessToken(userId: string, secret = EnvProvider.getInstance().get('ACCESS_TOKEN_SECRET')) {
  const expiresAt = Math.floor(Date.now() / 1000) + APP_CONFIG.security.access_token_expires_in_minutes * 60;
  return sign({ exp: expiresAt, sub: userId }, secret, APP_CONFIG.security.jwt_algorithm);
}

function cookie(token: string) {
  return { cookie: { [APP_CONFIG.http.accessTokenCookie.name]: token } };
}

function statusCode(response: { status: number }) {
  return response.status;
}

describe('streaming HTTP API', () => {
  it('rejects an access token that is not a JWT before creating a channel', async () => {
    const { client } = streamingApp();

    const response = await client.api.v1.channels.$post(cookie('not-a-jwt'));

    expect(statusCode(response)).toBe(400);
  });

  it('rejects an access token signed with another secret', async () => {
    const { client } = streamingApp();
    const token = await accessToken(new UserId().value, 'not-the-server-secret');

    const response = await client.api.v1.channels.$post(cookie(token));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: 'Unauthorized' });
  });

  it('creates one channel for the owner and rejects the second', async () => {
    const { client } = streamingApp();
    const ownerId = new UserId().value;
    const token = await accessToken(ownerId);

    const created = await client.api.v1.channels.$post(cookie(token));
    expect(created.status).toBe(201);
    if (created.status !== 201) {
      throw new Error('channel was not created');
    }
    const channel = await created.json();
    expect(channel.ownerId).toBe(ownerId);
    expect(channel.id).toBeString();
    expect(channel.createdAt).toBeString();
    expect(Object.keys(channel).sort()).toEqual(['createdAt', 'id', 'ownerId']);

    const conflict = await client.api.v1.channels.$post(cookie(token));
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({
      code: 'channel.already_exists',
      message: 'Channel already exists'
    });
  });

  it('creates a ready stream and rejects a second active one', async () => {
    const { client } = streamingApp();
    const token = await accessToken(new UserId().value);
    const channel = await client.api.v1.channels.$post(cookie(token));
    if (channel.status !== 201) {
      throw new Error('channel was not created');
    }
    const { id: channelId } = await channel.json();

    const created = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      param: { channelId },
      json: { title: '  Opening night  ', description: 'First broadcast' }
    });
    expect(created.status).toBe(201);
    if (created.status !== 201) {
      throw new Error('stream was not created');
    }
    const stream = await created.json();
    expect(stream).toMatchObject({
      channelId,
      title: 'Opening night',
      description: 'First broadcast',
      status: 'ready'
    });
    expect(Object.keys(stream).sort()).toEqual(['channelId', 'createdAt', 'description', 'id', 'status', 'title']);

    const conflict = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      param: { channelId },
      json: { title: 'Another', description: 'Still active' }
    });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({
      code: 'stream.already_active',
      message: 'Channel already has an active stream'
    });
  });

  it('hides a missing channel and a channel owned by someone else', async () => {
    const { client } = streamingApp();
    const owner = await accessToken(new UserId().value);
    const stranger = await accessToken(new UserId().value);
    const channel = await client.api.v1.channels.$post(cookie(owner));
    if (channel.status !== 201) {
      throw new Error('channel was not created');
    }
    const { id: channelId } = await channel.json();
    const body = { title: 'Hidden', description: 'Not yours' };

    const missing = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(owner),
      param: { channelId: new UserId().value },
      json: body
    });
    const foreign = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(stranger),
      param: { channelId },
      json: body
    });

    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ code: 'stream.channel.not_found', message: 'Channel not found' });
    expect(foreign.status).toBe(404);
    expect(await foreign.json()).toEqual({ code: 'stream.channel.not_found', message: 'Channel not found' });
  });

  it('rejects a title or description that breaks the domain rule', async () => {
    const { client } = streamingApp();
    const token = await accessToken(new UserId().value);
    const channel = await client.api.v1.channels.$post(cookie(token));
    if (channel.status !== 201) {
      throw new Error('channel was not created');
    }
    const { id: channelId } = await channel.json();

    const blankTitle = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      param: { channelId },
      json: { title: '   ', description: 'Visible' }
    });
    const longDescription = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      param: { channelId },
      json: { title: 'Visible', description: 'a'.repeat(MAX_TEXT_LENGTH + 1) }
    });

    expect(blankTitle.status).toBe(422);
    expect(await blankTitle.json()).toEqual({ code: 'stream.title.invalid', message: 'Invalid stream title' });
    expect(longDescription.status).toBe(422);
    expect(await longDescription.json()).toEqual({
      code: 'stream.description.invalid',
      message: 'Invalid stream description'
    });
  });

  it('stores a thumbnail and rejects a file that is not an image', async () => {
    const { client, media } = streamingApp();
    const token = await accessToken(new UserId().value);
    const channel = await client.api.v1.channels.$post(cookie(token));
    if (channel.status !== 201) {
      throw new Error('channel was not created');
    }
    const { id: channelId } = await channel.json();
    const stream = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      param: { channelId },
      json: { title: 'With picture', description: 'Thumbnail follows' }
    });
    if (stream.status !== 201) {
      throw new Error('stream was not created');
    }
    const { id: streamId } = await stream.json();

    const invalid = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(token),
      param: { streamId },
      form: { image: new File([new TextEncoder().encode('not an image')], 'note.txt', { type: 'text/plain' }) }
    });
    expect(invalid.status).toBe(422);
    expect(await invalid.json()).toEqual({ code: 'stream.thumbnail.invalid', message: 'Invalid thumbnail image' });
    expect(media.size).toBe(0);

    const updated = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(token),
      param: { streamId },
      form: { image: new File([PNG], 'thumb.png', { type: 'image/png' }) }
    });
    expect(updated.status).toBe(200);
    if (updated.status !== 200) {
      throw new Error('thumbnail was not stored');
    }
    const thumbnail = await updated.json();
    expect(thumbnail.thumbnail_key.startsWith(`thumbnails/${streamId}`)).toBe(true);
    expect(thumbnail.thumbnail_placeholder.startsWith('data:image/')).toBe(true);
    expect(media.size).toBe(2);
  });

  it('hides a missing stream and a stream owned by someone else', async () => {
    const { client } = streamingApp();
    const owner = await accessToken(new UserId().value);
    const stranger = await accessToken(new UserId().value);
    const channel = await client.api.v1.channels.$post(cookie(owner));
    if (channel.status !== 201) {
      throw new Error('channel was not created');
    }
    const { id: channelId } = await channel.json();
    const stream = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(owner),
      param: { channelId },
      json: { title: 'Owned', description: 'Private thumbnail' }
    });
    if (stream.status !== 201) {
      throw new Error('stream was not created');
    }
    const { id: streamId } = await stream.json();
    const image = new File([PNG], 'thumb.png', { type: 'image/png' });

    const missing = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(owner),
      param: { streamId: new UserId().value },
      form: { image }
    });
    const foreign = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(stranger),
      param: { streamId },
      form: { image }
    });

    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ code: 'stream.not_found', message: 'Stream not found' });
    expect(foreign.status).toBe(404);
    expect(await foreign.json()).toEqual({ code: 'stream.channel.not_found', message: 'Channel not found' });
  });
});
