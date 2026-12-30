import { type UseCaseFactory } from '@/infrastructure/factories/UseCaseFactory';
import { StreamId } from '@/modules/streams/domain/value-objects/StreamId';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IDomainEvents } from '@/shared/domain/events/domainEvents';
import { type ImageResult } from '@/shared/media/imageJobs';

/** What happens with an image once the worker is done. It may come twice, or after a newer image. */
export async function finishImage(useCases: UseCaseFactory, events: IDomainEvents, result: ImageResult) {
  const { context } = result;
  if (result.status === 'failed') {
    await events.publish('image.processed', { context, image: null });
    return;
  }

  const { format, placeholder, target } = result;
  const key = format === 'gif' ? `${target}.gif` : target;
  const save = () => {
    switch (context.kind) {
      case 'alert':
        return useCases.alerts.saveAlertImage().execute(new UserId(context.userId), context.alert, key);
      case 'avatar':
        return useCases.users.saveAvatar().execute(new UserId(context.userId), key, placeholder);
      case 'thumbnail':
        return useCases.streams.saveStreamThumbnail().execute(new StreamId(context.streamId), key, placeholder);
    }
  };
  if (await save()) {
    await events.publish('image.processed', { context, image: { key, placeholder } });
  }
}
