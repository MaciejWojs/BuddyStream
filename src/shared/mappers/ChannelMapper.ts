import { Channel } from '@/modules/channels/domain/entities/Channel';
import { ChannelId } from '@/modules/channels/domain/value-objects/ChannelId';
import { IvsBinding } from '@/modules/channels/domain/value-objects/IvsBinding';
import { ChannelSelect } from '@/modules/channels/infrastructure/dao/IChannel.dao';
import { UserId } from '@/modules/users/domain/value-objects/UserId';

export class ChannelMapper {
  static toDomain(channel: ChannelSelect): Channel {
    return new Channel(
      new ChannelId(channel.id),
      new UserId(channel.owner_id),
      IvsBinding.fromPersistence({
        arn: channel.ivs_arn,
        ingestEndpoint: channel.ingest_endpoint,
        playbackUrl: channel.playback_url,
        encryptedStreamKey: channel.stream_key_encrypted
      }),
      channel.created_at,
      channel.updated_at
    );
  }

  static toPersistence(channel: Channel) {
    return {
      id: channel.id.value,
      owner_id: channel.ownerId.value,
      ivs_arn: channel.ivs?.arn.value ?? null,
      ingest_endpoint: channel.ivs?.ingestEndpoint.value ?? null,
      playback_url: channel.ivs?.playbackUrl.value ?? null,
      stream_key_encrypted: channel.ivs?.encryptedStreamKey.value ?? null,
      created_at: channel.createdAt,
      updated_at: channel.updatedAt
    };
  }
}
