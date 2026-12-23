import { describe, expect, it } from 'bun:test';

import { EncryptedStreamKey } from '@/modules/channels/domain/value-objects/EncryptedStreamKey';
import { StreamKeyCipher } from '@/shared/video/StreamKeyCipher';

const streamKey = 'sk_eu-central-1_aBcDeFgHiJkL_0123456789abcdefghijklmnopqrstuvwx';
const keys = new StreamKeyCipher('ab'.repeat(32));

describe('StreamKeyCipher', () => {
  it('gives back the key and fits in the database', () => {
    const encrypted = keys.encrypt(streamKey);

    expect(new EncryptedStreamKey(encrypted).value).toBe(encrypted);
    expect(encrypted).not.toContain(streamKey);
    expect(keys.decrypt(encrypted)).toBe(streamKey);
  });

  it('never encrypts the same key to the same text', () => {
    expect(keys.encrypt(streamKey)).not.toBe(keys.encrypt(streamKey));
  });

  it('rejects a changed text and another secret', () => {
    const encrypted = keys.encrypt(streamKey);
    const changed = Buffer.from(encrypted, 'base64');
    changed[changed.length - 1]! ^= 1;

    expect(() => keys.decrypt(changed.toString('base64'))).toThrow();
    expect(() => new StreamKeyCipher('cd'.repeat(32)).decrypt(encrypted)).toThrow();
  });
});
