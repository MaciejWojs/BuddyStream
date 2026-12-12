import { describe, expect, it } from 'bun:test';

import { Permission } from '@/modules/authorization/domain/entities/Permission';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';
import { PermissionDescription } from '@/modules/authorization/domain/value-objects/permissions/PermissionDescription';
import { PermissionId } from '@/modules/authorization/domain/value-objects/permissions/PermissionId';
import { PermissionDaoTest } from '@/modules/authorization/infrastructure/dao/Permission.dao.test';
import { PermissionRepository } from '@/modules/authorization/infrastructure/repository/Permission.repository';

function repository() {
  return new PermissionRepository(new PermissionDaoTest());
}

function permission(code = 'chat_delete') {
  return new Permission(
    new PermissionId(),
    new PermissionCode(code),
    new PermissionDescription(null),
    new Date('2026-01-01T00:00:00.000Z'),
    null
  );
}

describe('PermissionRepository', () => {
  it('returns null when the permission does not exist', async () => {
    const permissions = repository();

    expect(await permissions.findById(new PermissionId())).toBeNull();
    expect(await permissions.findByCode(new PermissionCode('chat_delete'))).toBeNull();
  });

  it('saves a permission and finds the same row by id and code', async () => {
    const permissions = repository();
    const created = permission();

    await permissions.save(created);

    expect((await permissions.findById(created.id))?.code.value).toBe('CHAT_DELETE');
    expect((await permissions.findByCode(created.code))?.id.value).toBe(created.id.value);
  });
});
