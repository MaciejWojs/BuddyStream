import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { type UserSummary } from '@/modules/users/domain/userSummary';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

import { ChatError } from '../domain/errors/ChatErrors';

/** Reads each user once, however many items are theirs. */
export async function attachUsers<Item>(
  userRepository: IUserRepository,
  items: Item[],
  getUserId: (item: Item) => UserId
): Promise<{ item: Item; user: UserSummary }[]> {
  const ids = new Map(items.map((item) => [getUserId(item).value, getUserId(item)]));
  const users = await userRepository.findByIds([...ids.values()]);
  const summaries = new Map(users.map((user) => [user.userId.value, user.summarize()]));
  return items.map((item) => {
    const user = summaries.get(getUserId(item).value);
    if (!user) {
      throw new ChatError('chat.user.not_found');
    }
    return { item, user };
  });
}
