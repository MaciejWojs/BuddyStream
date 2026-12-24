export interface IStatisticsDao {
  countChat(streamId: string, ownerId: string): Promise<{ chatters: number; messages: number }>;
  countMessagesByMinute(streamId: string, since: Date): Promise<{ messages: number; minute: number }[]>;
  findMonths(channelId: string, limit: number): Promise<{ averageMs: number; month: string; streams: number }[]>;
  findTopChatters(
    streamId: string,
    ownerId: string,
    limit: number
  ): Promise<
    {
      messages: number;
      user: { avatarKey: string | null; avatarPlaceholder: string | null; id: string; username: string };
    }[]
  >;
}
