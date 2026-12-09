import { describe, expect, test } from 'bun:test';

import { readCookie } from '@/infrastructure/ws/readCookie';

describe('readCookie', () => {
  test('reads one cookie from the handshake header', () => {
    expect(readCookie('accessToken=abc; refreshToken=def', 'accessToken')).toBe('abc');
  });

  test('decodes an encoded value', () => {
    expect(readCookie('accessToken=a%2Bb', 'accessToken')).toBe('a+b');
  });

  test('returns undefined when the cookie is missing', () => {
    expect(readCookie(undefined, 'accessToken')).toBeUndefined();
    expect(readCookie('refreshToken=def', 'accessToken')).toBeUndefined();
  });

  test('throws when the value is not encoded', () => {
    expect(() => readCookie('accessToken=%', 'accessToken')).toThrow(URIError);
  });
});
