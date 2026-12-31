import { Stream } from '../domain/entities/Stream';

/** What happens to a stream that has just started, or whose recording is ready, without its owner doing anything. */
export interface IAutoPublish {
  execute(stream: Stream): Promise<void>;
}
