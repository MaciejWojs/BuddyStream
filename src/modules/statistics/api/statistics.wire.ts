import { type LiveStatistics } from '../application/usecases/GetLiveStatistics';

/** The dates become strings in JSON by themselves. */
export function wireStatistics(statistics: LiveStatistics) {
  return {
    ...statistics,
    topChatters: statistics.topChatters.map(({ messages, user }) => ({
      messages,
      user: {
        avatar_key: user.avatarKey,
        avatar_placeholder: user.avatarPlaceholder,
        id: user.id,
        username: user.username
      }
    }))
  };
}
