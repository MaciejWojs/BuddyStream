import { z } from 'zod';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';

const MIN_USERNAME_LENGTH = APP_CONFIG.domain.limits.users.min_username_length;
const MAX_USERNAME_LENGTH = APP_CONFIG.domain.limits.users.max_username_length;
const MAX_EMAIL_LENGTH = APP_CONFIG.database.limits.users.max_email_length;
const MIN_PASSWORD_LENGTH = APP_CONFIG.domain.limits.users.min_password_length;
const MAX_PASSWORD_LENGTH = APP_CONFIG.domain.limits.users.max_password_length;
const FORCE_UUID_V7 = APP_CONFIG.domain.force_uuid_v7;

export const baseTypeRegistry = z.registry<{ id: string }>();

/** PostgreSQL cannot store the NUL character. */
export const textSchema = z.string().refine((text) => !text.includes('\0'), 'No NUL character');

// It is a part of the address of the channel. Up to two _ may stand before the first letter, like in __Nick__.
export const usernameSchema = z
  .compile(
    z
      .string()
      .min(MIN_USERNAME_LENGTH)
      .max(MAX_USERNAME_LENGTH)
      .regex(/^_{0,2}[a-zA-Z][a-zA-Z0-9_-]*$/)
      .refine((name) => !/[_-]{3}|-$/.test(name), 'At most two _ or - in a row, and no - at the end')
      .refine((name) => name.replace(/[^_-]/g, '').length * 2 <= name.length, 'At most half of the name may be _ or -')
  )
  .register(baseTypeRegistry, { id: 'Username' });

// Outer spaces are cut off first, so the rules apply to the value that is stored.
export const emailSchema = z
  .compile(z.string().trim().pipe(z.email().max(MAX_EMAIL_LENGTH)))
  .register(baseTypeRegistry, { id: 'Email' });

export const passwordSchema = z
  .compile(z.string().trim().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH))
  .register(baseTypeRegistry, { id: 'Password' });

export const uuidSchema = z
  .compile(FORCE_UUID_V7 ? z.uuid({ version: 'v7' }) : z.uuid())
  .register(baseTypeRegistry, { id: 'Uuid' });
