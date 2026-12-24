import { describe, expect, test } from 'bun:test';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { KeyValueStore } from '@/infrastructure/key-value/KeyValueStore';
import { type ChatAction, chatAdmission, memoryRateCounter } from '@/modules/chat/api/chatAdmission';

import { KeyValueClientTest } from '../../infrastructure/key-value/KeyValueClientTest';

const limit = APP_CONFIG.domain.limits.chat.per_second.send;

describe('chatAdmission', () => {
  test('shares one sliding window across stores', async () => {
    let at = 1_700_000_000_000;
    const now = () => at;
    const root = KeyValueClientTest.create(now);
    const first = chatAdmission(new KeyValueStore(root.duplicate(), root.duplicate()), now);
    const second = chatAdmission(new KeyValueStore(root.duplicate(), root.duplicate()), now);
    const userId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2910';
    const otherUser = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2911';

    for (let sent = 0; sent < limit; sent += 1) {
      expect(await first.allow('send', userId)).toBe(true);
    }

    expect(await second.allow('send', userId)).toBe(false);
    expect(await second.allow('send', otherUser)).toBe(true);

    at += 1000;
    expect(await second.allow('send', userId)).toBe(false);

    at += 1000;
    expect(await first.allow('send', userId)).toBe(true);
  });

  test('counts in memory when there is no store', async () => {
    let at = 1_700_000_000_000;
    const now = () => at;
    const admission = chatAdmission(memoryRateCounter(now), now);
    const userId = '01932f6a-7b4c-7c1a-8f2e-6d5c4b3a2910';

    for (let sent = 0; sent < limit; sent += 1) {
      expect(await admission.allow('send', userId)).toBe(true);
    }

    expect(await admission.allow('send', userId)).toBe(false);
    at += 1000;
    expect(await admission.allow('send', userId)).toBe(false);
    at += 1000;
    expect(await admission.allow('send', userId)).toBe(true);
  });

  test('counts every action on its own', async () => {
    const now = () => 1_700_000_000_000;
    const admission = chatAdmission(memoryRateCounter(now), now);
    const { per_second } = APP_CONFIG.domain.limits.chat;
    const allowed = { edit: 0, join: 0, moderate: 0, react: 0, send: 0 };

    for (const action of Object.keys(allowed) as ChatAction[]) {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        allowed[action] += Number(await admission.allow(action, 'user'));
      }
    }

    expect(allowed).toEqual(per_second);
  });
});
