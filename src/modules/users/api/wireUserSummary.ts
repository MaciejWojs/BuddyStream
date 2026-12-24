import { type UserSummary } from '../domain/userSummary';

export function wireUserSummary(user: UserSummary) {
  return {
    avatar_key: user.avatarKey,
    avatar_placeholder: user.avatarPlaceholder,
    id: user.id.value,
    username: user.username.value
  };
}
