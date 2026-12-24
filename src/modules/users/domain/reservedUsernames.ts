/** Without _ and -, because they do not count. */
const RESERVED = new Set([
  'admin',
  'administracja',
  'administrator',
  'anonymous',
  'api',
  'bot',
  'buddystream',
  'help',
  'helpdesk',
  'mod',
  'moderacja',
  'moderator',
  'null',
  'obsluga',
  'official',
  'oficjalny',
  'pomoc',
  'root',
  'security',
  'staff',
  'superuser',
  'support',
  'system',
  'undefined',
  'webmaster'
]);

const LETTERS: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };

/** Also `Admin`, `__admin__`, `adm1n` and `admin123`, but not `badminton`. */
export function isReservedUsername(username: string) {
  const plain = username
    .toLowerCase()
    .replace(/[_-]/g, '')
    .replace(/\d+$/, '')
    .replace(/\d/g, (digit) => LETTERS[digit] ?? digit);
  return RESERVED.has(plain);
}
