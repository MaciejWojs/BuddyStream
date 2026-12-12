import { describe, expect, it } from 'bun:test';

import { AuthorizationError } from '@/modules/authorization/domain/errors/AuthorizationErrors';
import { PermissionCode } from '@/modules/authorization/domain/value-objects/permissions/PermissionCode';

describe('PermissionCode', () => {
  it('keeps a dotted catalog code and stores it in upper case', () => {
    expect(new PermissionCode('chat.delete').value).toBe('CHAT.DELETE');
  });

  it('rejects a code made only of separators', () => {
    expect(() => new PermissionCode('......')).toThrow(AuthorizationError);
  });
});
