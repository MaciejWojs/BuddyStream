import { type IAutoPublish } from '../IAutoPublish';

/** Does nothing: the owner publishes it themselves. */
export class KeepPrivate implements IAutoPublish {
  async execute() {}
}
