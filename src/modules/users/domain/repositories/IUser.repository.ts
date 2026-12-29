import { User } from '../entities/User';
import { Email } from '../value-objects/Email';
import { UserId } from '../value-objects/UserId';
import { Username } from '../value-objects/Username';

export interface IUserRepository {
  /** Decides on the current user, which nobody else can change in the meantime. */
  change(id: UserId, decide: (user: User) => User): Promise<User>;
  /** The last blocked first. */
  findBlocked(): Promise<User[]>;
  findById(id: UserId): Promise<User | null>;
  findByIds(ids: UserId[]): Promise<User[]>;
  findByUsername(username: Username): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
  save(user: User): Promise<void>;
  delete(id: UserId): Promise<void>;
}
