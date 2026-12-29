import { streams } from '@/infrastructure/db/schema/streaming/core/streams';

export type StreamSelect = typeof streams.$inferSelect;

export type StreamInsert = typeof streams.$inferInsert;

export interface IStreamDao {
  change(id: string, decide: (stream: StreamSelect) => StreamSelect): Promise<StreamSelect | null>;
  create(stream: StreamInsert): Promise<StreamSelect | null>;
  deleteReady(id: string): Promise<boolean>;
  findActive(): Promise<StreamSelect[]>;
  findActiveByChannelId(channelId: string): Promise<StreamSelect | null>;
  findById(id: string): Promise<StreamSelect | null>;
  findWithoutRecording(): Promise<StreamSelect[]>;
  hasIvsStream(ivsStreamId: string): Promise<boolean>;
  update(stream: StreamSelect): Promise<StreamSelect>;
}
