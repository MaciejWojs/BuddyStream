import { afterEach, beforeEach, describe, expect, it, setSystemTime } from 'bun:test';

import { randomUUIDv7 } from 'bun';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { PermissionDescription } from '@/modules/authorization/domain/value-objects/permissions/PermissionDescription';
import { RoleCode } from '@/modules/authorization/domain/value-objects/roles/shared/RoleCode';
import { RoleDescription } from '@/modules/authorization/domain/value-objects/roles/shared/RoleDescription';
import { RoleName } from '@/modules/authorization/domain/value-objects/roles/shared/RoleName';
import { GlobalRoleMapper } from '@/modules/authorization/infrastructure/mappers/GlobalRole.mapper';
import { PermissionMapper } from '@/modules/authorization/infrastructure/mappers/Permission.mapper';
import { StreamerRoleMapper } from '@/modules/authorization/infrastructure/mappers/StreamerRole.mapper';

const { database, domain } = APP_CONFIG;
const now = new Date('2026-01-02T00:00:00.000Z');

const row = {
  id: randomUUIDv7(),
  code: 'MODERATOR',
  description: 'Stary opis',
  created_at: new Date('2026-01-01T00:00:00.000Z'),
  updated_at: null
};

beforeEach(() => {
  setSystemTime(now);
});

afterEach(() => {
  setSystemTime();
});

describe.each([
  {
    type: PermissionCode,
    min: domain.limits.permissions.min_code_length,
    max: database.limits.permissions.max_code_length,
    code: 'permission.code.invalid'
  },
  {
    type: RoleCode,
    min: domain.limits.roles.min_code_length,
    max: database.limits.roles.max_code_length,
    code: 'role.code.invalid'
  },
  {
    type: RoleName,
    min: domain.limits.roles.min_name_length,
    max: database.limits.roles.max_name_length,
    code: 'role.name.invalid'
  }
])('$code', ({ type, min, max, code }) => {
  it('accepts both ends of the allowed length', () => {
    expect(new type(` ${'A'.repeat(min)} `).value).toHaveLength(min);
    expect(new type('A'.repeat(max)).value).toHaveLength(max);
  });

  it.each(['', 'A'.repeat(min - 1), 'A'.repeat(max + 1), '_'.repeat(min), 'WITH SPACE', 'CODE123'])(
    'rejects %p',
    (value) => {
      expect(() => new type(value)).toThrow(expect.objectContaining({ code }));
    }
  );
});

describe('role texts', () => {
  it('stores a code in upper case and keeps the case of a name', () => {
    expect(new RoleCode('moderator').value).toBe('MODERATOR');
    expect(new RoleName('Moderator').value).toBe('Moderator');
  });
});

describe.each([
  {
    type: PermissionDescription,
    max: database.limits.permissions.max_description_length,
    code: 'permission.description.invalid'
  },
  { type: RoleDescription, max: database.limits.roles.max_description_length, code: 'role.description.invalid' }
])('$code', ({ type, max, code }) => {
  it('turns a missing or blank description into null', () => {
    expect(new type().value).toBeNull();
    expect(new type('   ').value).toBeNull();
  });

  it('trims the text and limits its length', () => {
    expect(new type(` ${'a'.repeat(max)} `).value).toHaveLength(max);
    expect(() => new type('a'.repeat(max + 1))).toThrow(expect.objectContaining({ code }));
  });
});

describe.each([
  { name: 'GlobalRole', mapper: GlobalRoleMapper },
  { name: 'StreamerRole', mapper: StreamerRoleMapper }
])('$name', ({ mapper }) => {
  it('changes only the field that was updated', () => {
    const before = { ...row, name: 'Moderator' };
    const role = mapper.toDomain(before);
    const after = { ...before, updated_at: now };

    expect(mapper.toDomain(before).updateName(new RoleName('Opiekun'))).toEqual(
      mapper.toDomain({ ...after, name: 'Opiekun' })
    );
    expect(role.updateCode(new RoleCode('GUARDIAN'))).toEqual(mapper.toDomain({ ...after, code: 'GUARDIAN' }));
    expect(role.updateDescription(new RoleDescription(null))).toEqual(mapper.toDomain({ ...after, description: null }));
    expect(role).toEqual(mapper.toDomain(before));
  });
});

describe('Permission', () => {
  it('changes only the field that was updated', () => {
    const permission = PermissionMapper.toDomain(row);
    const after = { ...row, updated_at: now };

    expect(PermissionMapper.toPersistence(permission.updateCode(new PermissionCode('CHAT.DELETE')))).toEqual({
      ...after,
      code: 'CHAT.DELETE'
    });
    expect(PermissionMapper.toPersistence(permission.updateDescription(new PermissionDescription(null)))).toEqual({
      ...after,
      description: null
    });
    expect(PermissionMapper.toPersistence(permission)).toEqual(row);
  });
});
