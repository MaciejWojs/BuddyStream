import { describe, expect, it } from 'bun:test';

import { isReservedUsername } from '@/modules/users/domain/reservedUsernames';

describe('isReservedUsername', () => {
  it.each(['admin', 'Admin', '__admin__', 'ad-min', 'adm1n', 'admin123', 'supp0rt', 'Buddy_Stream', 'r00t'])(
    'reserves %j',
    (name) => {
      expect(isReservedUsername(name)).toBe(true);
    }
  );

  it.each(['ada', 'badminton', 'admiral', 'modest', 'robot', 'systematic', 'jan123'])('leaves %j free', (name) => {
    expect(isReservedUsername(name)).toBe(false);
  });
});
