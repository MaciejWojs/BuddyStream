import { User } from '../../domain/entities/User';
import { UserError } from '../../domain/errors/UserErrors';
import { IUserRepository } from '../../domain/repositories/IUser.repository';
import { Email } from '../../domain/value-objects/Email';
import { UserId } from '../../domain/value-objects/UserId';
import { Username } from '../../domain/value-objects/Username';
import { IUserDao } from '../dao/IUser.dao';
import { UserMapper } from '../mappers/User.mapper';

export class UserRepository implements IUserRepository {
  constructor(private readonly userDao: IUserDao) {
    this.userDao = userDao;
  }

  async change(id: UserId, decide: (user: User) => User) {
    const row = await this.userDao.change(id.value, (current) =>
      UserMapper.toPersistence(decide(UserMapper.toDomain(current)))
    );
    if (!row) {
      throw new UserError('user.not_found');
    }
    return UserMapper.toDomain(row);
  }

  async delete(id: UserId) {
    await this.userDao.delete(id.value);
  }

  async findBlocked() {
    const users = await this.userDao.findBlocked();
    return users.map((user) => UserMapper.toDomain(user));
  }

  async findByEmail(email: Email) {
    const user = await this.userDao.findByEmail(email.value);
    return user ? UserMapper.toDomain(user) : null;
  }

  async findById(id: UserId) {
    const user = await this.userDao.findById(id.value);
    return user ? UserMapper.toDomain(user) : null;
  }

  async findByIds(ids: UserId[]) {
    const users = await this.userDao.findByIds(ids.map((id) => id.value));
    return users.map((user) => UserMapper.toDomain(user));
  }

  async findByUsername(username: Username) {
    const user = await this.userDao.findByUsername(username.value);
    return user ? UserMapper.toDomain(user) : null;
  }

  async save(user: User) {
    const existingUser = await this.findById(user.userId);
    if (existingUser) {
      await this.userDao.update(UserMapper.toPersistence(user));
      return;
    }
    const created = await this.userDao.create(UserMapper.toPersistence(user));
    if (!created) {
      const emailTaken = await this.userDao.findByEmail(user.email.value);
      throw new UserError(emailTaken ? 'user.already_exists' : 'user.username.taken');
    }
  }
}
