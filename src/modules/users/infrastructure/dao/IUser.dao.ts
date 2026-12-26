import { users } from '@/infrastructure/db/schema/users';

export type UserSelect = typeof users.$inferSelect;
export type UserInsert = typeof users.$inferInsert;

export interface IUserDao {
  change(id: string, decide: (user: UserSelect) => UserSelect): Promise<UserSelect | null>;
  /** The last blocked first. */
  findBlocked(): Promise<UserSelect[]>;
  findById(id: string): Promise<UserSelect | null>;
  findByIds(ids: string[]): Promise<UserSelect[]>;
  findByUsername(username: string): Promise<UserSelect | null>;
  findByEmail(email: string): Promise<UserSelect | null>;
  create(user: UserInsert): Promise<UserSelect | null>;
  update(user: UserSelect): Promise<UserSelect>;
  delete(id: string): Promise<void>;
}
