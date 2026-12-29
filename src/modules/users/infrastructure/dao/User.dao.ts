import { desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';

import { DatabaseClient } from '@/infrastructure/db/client';
import { getBrokenConstraint } from '@/infrastructure/db/getBrokenConstraint';
import { users } from '@/infrastructure/db/schema/users';

import { UserError } from '../../domain/errors/UserErrors';
import { IUserDao, UserInsert, UserSelect } from './IUser.dao';

export class UserDao implements IUserDao {
  constructor(private readonly db: DatabaseClient) {
    this.db = db;
  }

  async change(id: string, decide: (user: UserSelect) => UserSelect) {
    const change = this.db.transaction(async (tx) => {
      const [current] = await tx.select().from(users).where(eq(users.id, id)).for('no key update');
      if (!current) {
        return null;
      }
      const [changed] = await tx.update(users).set(decide(current)).where(eq(users.id, id)).returning();
      return changed ?? null;
    });
    return change.catch((error: unknown) => {
      // Somebody else has taken the value since it was checked.
      switch (getBrokenConstraint(error)) {
        case 'users_email_key':
          throw new UserError('user.email.taken');
        case 'users_username_lower_idx':
          throw new UserError('user.username.taken');
        default:
          throw error;
      }
    });
  }

  async create(data: UserInsert) {
    const [row] = await this.db.insert(users).values(data).onConflictDoNothing().returning();
    return row ?? null;
  }

  async delete(id: string) {
    await this.db.delete(users).where(eq(users.id, id));
  }

  async findBlocked() {
    return this.db.select().from(users).where(isNotNull(users.blocked_at)).orderBy(desc(users.blocked_at));
  }

  async findByEmail(email: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    return user ?? null;
  }

  async findById(id: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user ?? null;
  }

  async findByIds(ids: string[]) {
    return this.db.select().from(users).where(inArray(users.id, ids));
  }

  /** Ignores the case. */
  async findByUsername(username: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(sql`lower(${users.username})`, username.toLowerCase()));
    return user ?? null;
  }

  async update(data: UserSelect) {
    const [user] = await this.db.update(users).set(data).where(eq(users.id, data.id)).returning();
    if (!user) {
      throw new Error('Failed to update user');
    }
    return user;
  }
}
