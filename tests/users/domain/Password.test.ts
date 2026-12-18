import { describe, expect, it } from 'bun:test';
import crypto from 'node:crypto';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { Password } from '@/modules/users/domain/value-objects/Passord';

const strongRawPassword = 'Ww`^5oc`CX=6#0I8#v39#x%_8Yt)1r';

const MIN_PASSWORD_LENGTH = APP_CONFIG.domain.limits.users.min_password_length;
const MAX_PASSWORD_LENGTH = APP_CONFIG.domain.limits.users.max_password_length;
describe('Password', () => {
  describe('create', () => {
    it('should create a new Password object from a raw password', async () => {
      const password = await Password.create(strongRawPassword);
      expect(password).toBeInstanceOf(Password);
    });

    it('should verify a password against the hashed password', async () => {
      const password = await Password.create(strongRawPassword);
      const result = await password.verify(strongRawPassword);
      expect(result).toBe(true);
    });

    it('should create a new Password object from a hash', async () => {
      const password = (await Password.create(strongRawPassword)).value;
      const result = await Password.fromHash(password);
      expect(result).toBeInstanceOf(Password);
    });
  });
  describe('length', () => {
    it('Password minimal length should be met', async () => {
      const invalidPassword = strongRawPassword.slice(0, MIN_PASSWORD_LENGTH - 1);
      await expect(Password.create(invalidPassword)).rejects.toEqual(
        expect.objectContaining({ code: 'user.password.invalid', message: 'Invalid password' })
      );
    });
    it('Password maximum length should be enforced', async () => {
      const invalidPassword = `${crypto.randomBytes(MAX_PASSWORD_LENGTH + 1).toString('hex')}#12354`;
      await expect(Password.create(invalidPassword)).rejects.toEqual(
        expect.objectContaining({ code: 'user.password.invalid', message: 'Invalid password' })
      );
    });
  });

  describe('strength', () => {
    it('Password strength should be met', async () => {
      const invalidPassword = 'a'.repeat(MIN_PASSWORD_LENGTH);
      await expect(Password.create(invalidPassword)).rejects.toEqual(
        expect.objectContaining({ code: 'user.password.too_weak', message: 'Password is not strong enough' })
      );
    });
  });

  describe('complexity', () => {
    it.each(['zielony-kajak-77!', 'ZIELONY-KAJAK-77!', 'Zielony-Kajak-Ra!', 'Zielony-Kajak-77x'])(
      'rejects %p, which lacks one kind of character',
      async (password) => {
        await expect(Password.create(password)).rejects.toEqual(
          expect.objectContaining({ code: 'user.password.complexity' })
        );
      }
    );
  });

  describe('verify', () => {
    it('rejects another password', async () => {
      const password = await Password.create(strongRawPassword);

      expect(await password.verify(`${strongRawPassword}x`)).toBe(false);
    });

    // Known bug: `create` trims the password and `verify` does not. Change to `it` once it is fixed.
    it.failing('accepts the same characters that created the password, outer spaces included', async () => {
      const typed = ` ${strongRawPassword} `;
      const password = await Password.create(typed);

      expect(await password.verify(typed)).toBe(true);
    });
  });
});
