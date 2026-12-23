import { describe, expect, it } from 'bun:test';

import { maxStreamTextLength, openStreaming, statusCode, userId } from './streamingClient';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

describe('streaming HTTP API', () => {
  it('rejects an access token that is not a JWT before creating a channel', async () => {
    const { client, cookie } = openStreaming();

    const response = await client.api.v1.channels.$post(cookie('not-a-jwt'));

    expect(statusCode(response)).toBe(422);
    const body: unknown = await response.json();
    expect(body).toEqual({
      cause: [{ error: 'Invalid JWT', field: 'accessToken' }],
      message: 'ValidationError'
    });
  });

  it('rejects an access token signed with another secret', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const token = await accessToken(userId(), 'not-the-server-secret');

    const response = await client.api.v1.channels.$post(cookie(token));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ message: 'Unauthorized' });
  });

  it('creates one channel for the owner and rejects the second', async () => {
    const { accessToken, client, cookie } = openStreaming();
    const ownerId = userId();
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

  it('gives the broadcasting key only to the owner of the channel', async () => {
    const { accessToken, channel, client, cookie } = openStreaming();
    const owner = await accessToken(userId());
    const { id: channelId } = await channel(owner);
    const ingest = client.api.v1.channels[':channelId'].ingest;

    const response = await ingest.$get({ ...cookie(owner), param: { channelId } });
    const foreign = await ingest.$get({ ...cookie(await accessToken(userId())), param: { channelId } });

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({
      server: 'rtmps://a1b2c3.global-contribute.live-video.net:443/app/',
      streamKey: `sk_eu-central-1_${channelId}`
    });
    expect(foreign.status).toBe(404);
  });

  it('replaces the broadcasting key only for the owner of the channel', async () => {
    const { accessToken, channel, client, cookie } = openStreaming();
    const owner = await accessToken(userId());
    const { id: channelId } = await channel(owner);
    const { ingest } = client.api.v1.channels[':channelId'];

    const foreign = await ingest.key.$post({ ...cookie(await accessToken(userId())), param: { channelId } });
    const replaced = await ingest.key.$post({ ...cookie(owner), param: { channelId } });

    expect(foreign.status).toBe(404);
    expect(replaced.status).toBe(204);
    const response = await ingest.$get({ ...cookie(owner), param: { channelId } });
    expect(await response.json()).toMatchObject({ streamKey: `sk_eu-central-1_${channelId}_new` });
  });

  it('cancels a stream once', async () => {
    const { accessToken, channel, client, cookie, stream } = openStreaming();
    const token = await accessToken(userId());
    const { id: channelId } = await channel(token);
    const { id: streamId } = await stream(token, channelId, { description: 'Not today', title: 'Cancelled' });
    const cancel = () => client.api.v1.streams[':streamId'].$delete({ ...cookie(token), param: { streamId } });

    expect(statusCode(await cancel())).toBe(204);
    expect(statusCode(await cancel())).toBe(404);
  });

  it('creates a ready stream and rejects a second active one', async () => {
    const { accessToken, channel, client, cookie } = openStreaming();
    const token = await accessToken(userId());
    const { id: channelId } = await channel(token);

    const created = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      json: { description: 'First broadcast', title: '  Opening night  ' },
      param: { channelId }
    });
    expect(created.status).toBe(201);
    if (created.status !== 201) {
      throw new Error('stream was not created');
    }
    const stream = await created.json();
    expect(stream).toMatchObject({
      channelId,
      description: 'First broadcast',
      status: 'ready',
      title: 'Opening night'
    });
    expect(Object.keys(stream).sort()).toEqual(['channelId', 'createdAt', 'description', 'id', 'status', 'title']);

    const conflict = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      json: { description: 'Still active', title: 'Another' },
      param: { channelId }
    });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({
      code: 'stream.already_active',
      message: 'Channel already has an active stream'
    });
  });

  it('hides a missing channel and a channel owned by someone else', async () => {
    const { accessToken, channel, client, cookie } = openStreaming();
    const owner = await accessToken(userId());
    const stranger = await accessToken(userId());
    const { id: channelId } = await channel(owner);
    const body = { description: 'Not yours', title: 'Hidden' };

    const missing = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(owner),
      json: body,
      param: { channelId: userId() }
    });
    const foreign = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(stranger),
      json: body,
      param: { channelId }
    });

    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ code: 'stream.channel.not_found', message: 'Channel not found' });
    expect(foreign.status).toBe(404);
    expect(await foreign.json()).toEqual({ code: 'stream.channel.not_found', message: 'Channel not found' });
  });

  it('rejects a title or description that breaks the domain rule', async () => {
    const { accessToken, channel, client, cookie } = openStreaming();
    const token = await accessToken(userId());
    const { id: channelId } = await channel(token);

    const blankTitle = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      json: { description: 'Visible', title: '   ' },
      param: { channelId }
    });
    const longDescription = await client.api.v1.channels[':channelId'].streams.$post({
      ...cookie(token),
      json: { description: 'a'.repeat(maxStreamTextLength + 1), title: 'Visible' },
      param: { channelId }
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
    const { accessToken, channel, client, cookie, media, stream } = openStreaming();
    const token = await accessToken(userId());
    const { id: channelId } = await channel(token);
    const { id: streamId } = await stream(token, channelId, {
      description: 'Thumbnail follows',
      title: 'With picture'
    });

    const invalid = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(token),
      form: { image: new File([new TextEncoder().encode('not an image')], 'note.txt', { type: 'text/plain' }) },
      param: { streamId }
    });
    expect(invalid.status).toBe(422);
    expect(await invalid.json()).toEqual({ code: 'stream.thumbnail.invalid', message: 'Invalid thumbnail image' });
    expect(media.size).toBe(0);

    const updated = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(token),
      form: { image: new File([PNG], 'thumb.png', { type: 'image/png' }) },
      param: { streamId }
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
    const { accessToken, channel, client, cookie, stream } = openStreaming();
    const owner = await accessToken(userId());
    const stranger = await accessToken(userId());
    const { id: channelId } = await channel(owner);
    const { id: streamId } = await stream(owner, channelId, { description: 'Private thumbnail', title: 'Owned' });
    const image = new File([PNG], 'thumb.png', { type: 'image/png' });

    const missing = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(owner),
      form: { image },
      param: { streamId: userId() }
    });
    const foreign = await client.api.v1.streams[':streamId'].thumbnail.$put({
      ...cookie(stranger),
      form: { image },
      param: { streamId }
    });

    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ code: 'stream.not_found', message: 'Stream not found' });
    expect(foreign.status).toBe(404);
    expect(await foreign.json()).toEqual({ code: 'stream.channel.not_found', message: 'Channel not found' });
  });
});
