import { describe, expect, it } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { EncryptedStreamKey } from '@/modules/channels/domain/value-objects/EncryptedStreamKey';
import { IngestEndpoint } from '@/modules/channels/domain/value-objects/IngestEndpoint';
import { IvsArn } from '@/modules/channels/domain/value-objects/IvsArn';
import { IvsBinding } from '@/modules/channels/domain/value-objects/IvsBinding';
import { PlaybackUrl } from '@/modules/channels/domain/value-objects/PlaybackUrl';

const MAX_LENGTH = APP_CONFIG.database.limits.channels.max_ivs_binding_length;

const parts = {
  arn: 'arn:aws:ivs:eu-central-1:123456789012:channel/Abcd1234',
  ingestEndpoint: 'a1b2c3.global-contribute.live-video.net',
  playbackUrl: 'https://example.com/playback.m3u8',
  encryptedStreamKey: 'ciphertext'
};

describe('IvsArn', () => {
  it('accepts a channel ARN', () => {
    expect(new IvsArn(` ${parts.arn} `).value).toBe(parts.arn);
  });

  it.each([
    '',
    'arn:aws:s3:::bucket',
    'arn:aws:ivs:eu-central-1:123:channel/Abcd1234',
    'arn:aws:ivs:eu-central-1:123456789012:stream-key/Abcd1234',
    `${parts.arn}${'a'.repeat(MAX_LENGTH)}`
  ])('rejects %p', (arn) => {
    expect(() => new IvsArn(arn)).toThrow(expect.objectContaining({ code: 'channel.ivs_arn.invalid' }));
  });
});

describe('IngestEndpoint', () => {
  it('stores the host name in lower case', () => {
    expect(new IngestEndpoint(' A1.Live-Video.NET ').value).toBe('a1.live-video.net');
  });

  it.each(['', 'localhost', 'rtmps://a1.live-video.net', 'a1.live-video.net:443', 'a1.live-video.net/app'])(
    'rejects %p',
    (endpoint) => {
      expect(() => new IngestEndpoint(endpoint)).toThrow(
        expect.objectContaining({ code: 'channel.ingest_endpoint.invalid' })
      );
    }
  );
});

describe('PlaybackUrl', () => {
  it('accepts an HTTP address', () => {
    expect(new PlaybackUrl(` ${parts.playbackUrl} `).value).toBe(parts.playbackUrl);
  });

  it.each(['', 'playback.m3u8', 'javascript:alert(1)', `https://example.com/${'a'.repeat(MAX_LENGTH)}`])(
    'rejects %p',
    (url) => {
      expect(() => new PlaybackUrl(url)).toThrow(expect.objectContaining({ code: 'channel.playback_url.invalid' }));
    }
  );
});

describe('EncryptedStreamKey', () => {
  it('keeps the ciphertext as it is', () => {
    expect(new EncryptedStreamKey('AbC+/=').value).toBe('AbC+/=');
  });

  it.each(['sk_eu-central-1_secret', ' SK_eu-central-1_secret'])('never takes the plain key %p', (key) => {
    expect(() => new EncryptedStreamKey(key)).toThrow(
      expect.objectContaining({ code: 'channel.stream_key.plaintext' })
    );
  });

  it.each(['', 'with space', 'a'.repeat(MAX_LENGTH + 1)])('rejects %p', (key) => {
    expect(() => new EncryptedStreamKey(key)).toThrow(expect.objectContaining({ code: 'channel.stream_key.invalid' }));
  });
});

describe('IvsBinding', () => {
  it('is absent when the channel has no IVS column filled', () => {
    expect(
      IvsBinding.fromPersistence({ arn: null, ingestEndpoint: null, playbackUrl: null, encryptedStreamKey: null })
    ).toBeNull();
  });

  it.each(['arn', 'ingestEndpoint', 'playbackUrl', 'encryptedStreamKey'])('rejects a binding without %s', (missing) => {
    expect(() => IvsBinding.fromPersistence({ ...parts, [missing]: null })).toThrow(
      expect.objectContaining({ code: 'channel.ivs_binding.incomplete' })
    );
  });
});
