import { SQL } from 'bun';
import { DrizzleQueryError } from 'drizzle-orm';

const UNIQUE_VIOLATION = '23505';

/** The name of the unique constraint that refused the query. */
export function getBrokenConstraint(error: unknown) {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;
  return cause instanceof SQL.PostgresError && cause.errno === UNIQUE_VIOLATION ? cause.constraint : undefined;
}
