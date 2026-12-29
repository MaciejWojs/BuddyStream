import { randomUUIDv7 } from 'bun';

import { UserError } from '@/modules/users/domain/errors/UserErrors';
import { IUserDao, type UserInsert, type UserSelect } from '@/modules/users/infrastructure/dao/IUser.dao';

export class UserDaoTest implements IUserDao {
  private readonly byId = new Map<string, UserSelect>();

  private readonly emails = new Set<string>();

  readonly rows: UserSelect[] = [];

  private readonly usernames = new Set<string>();

  async change(id: string, decide: (user: UserSelect) => UserSelect) {
    const current = this.byId.get(id);
    return current ? this.update(decide({ ...current })) : null;
  }

  private copy(row: UserSelect | undefined) {
    return row ? { ...row } : null;
  }

  async create(data: UserInsert) {
    const row = this.materialize(data);
    if (this.byId.has(row.id) || this.usernames.has(row.username.toLowerCase()) || this.emails.has(row.email)) {
      return null;
    }

    this.rows.push(row);
    this.byId.set(row.id, row);
    this.usernames.add(row.username.toLowerCase());
    this.emails.add(row.email);
    return { ...row };
  }

  async delete(id: string) {
    const current = this.byId.get(id);
    if (!current) {
      return;
    }

    this.rows.splice(this.rows.indexOf(current), 1);
    this.byId.delete(id);
    this.usernames.delete(current.username.toLowerCase());
    this.emails.delete(current.email);
  }

  async findBlocked() {
    return this.rows
      .filter((row) => row.blocked_at)
      .sort((a, b) => b.blocked_at!.getTime() - a.blocked_at!.getTime())
      .map((row) => ({ ...row }));
  }

  async findByEmail(email: string) {
    if (!this.emails.has(email)) {
      return null;
    }
    return this.copy(this.rows.find((row) => row.email === email));
  }

  async findById(id: string) {
    return this.copy(this.byId.get(id));
  }

  async findByIds(ids: string[]) {
    return this.rows.filter((row) => ids.includes(row.id)).map((row) => ({ ...row }));
  }

  async findByUsername(username: string) {
    return this.copy(this.rows.find((row) => row.username.toLowerCase() === username.toLowerCase()));
  }

  private materialize(data: UserInsert): UserSelect {
    return {
      id: data.id ?? randomUUIDv7(),
      username: data.username,
      email: data.email,
      password_hash: data.password_hash,
      avatar_key: data.avatar_key ?? null,
      avatar_placeholder: data.avatar_placeholder ?? null,
      blocked_at: data.blocked_at ?? null,
      created_at: data.created_at ?? new Date(),
      updated_at: data.updated_at ?? null
    };
  }

  async update(data: UserSelect) {
    const current = this.byId.get(data.id);
    if (!current) {
      throw new Error('Failed to update user');
    }

    const username = data.username.toLowerCase();
    const usernameTaken = username !== current.username.toLowerCase() && this.usernames.has(username);
    const emailTaken = data.email !== current.email && this.emails.has(data.email);
    if (usernameTaken || emailTaken) {
      throw new UserError(usernameTaken ? 'user.username.taken' : 'user.email.taken');
    }

    this.usernames.delete(current.username.toLowerCase());
    this.emails.delete(current.email);
    this.usernames.add(username);
    this.emails.add(data.email);

    const next = { ...data };
    this.rows[this.rows.indexOf(current)] = next;
    this.byId.set(next.id, next);
    return { ...next };
  }
}
