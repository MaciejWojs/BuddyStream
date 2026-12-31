import { describe, expect, it } from 'bun:test';

import { globalRoles } from '@/infrastructure/db/schema/roles-and-permissions/global_roles';
import { permissions } from '@/infrastructure/db/schema/roles-and-permissions/permissions';
import { globalRolePermissions } from '@/infrastructure/db/schema/roles-and-permissions/relation/global_role_permissions';
import { GlobalUserRoleDao } from '@/modules/authorization/infrastructure/dao/GlobalUserRole.dao';

import { saveUser } from './fixtures';
import { rolledBack } from './postgres';

describe('GlobalUserRoleDao', () => {
  it(
    'lists once each permission that the user has from the roles',
    rolledBack(async (db) => {
      const [helper, editor, other] = await db
        .insert(globalRoles)
        .values(['helper', 'editor', 'other'].map((name) => ({ code: `test.${name}`, name })))
        .returning();
      const [remove, block, end] = await db
        .insert(permissions)
        .values(['test.remove', 'test.block', 'test.end'].map((code) => ({ code })))
        .returning();
      await db.insert(globalRolePermissions).values([
        { global_role_id: helper!.id, permission_id: remove!.id },
        { global_role_id: editor!.id, permission_id: remove!.id },
        { global_role_id: editor!.id, permission_id: block!.id },
        { global_role_id: other!.id, permission_id: end!.id }
      ]);
      const [ada, bob] = [await saveUser(db, 'ada'), await saveUser(db, 'bob')];
      const roles = new GlobalUserRoleDao(db);
      await roles.grant(ada.id, helper!.id);
      await roles.grant(ada.id, editor!.id);
      await roles.grant(bob.id, other!.id);

      expect(await roles.listPermissionCodes(ada.id)).toEqual(['test.block', 'test.remove']);
      expect(await roles.listPermissionCodes(bob.id)).toEqual(['test.end']);
    })
  );
});
