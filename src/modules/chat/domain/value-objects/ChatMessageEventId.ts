import { BaseUUID } from '@/shared/value-objects/BaseUUID';

export class ChatMessageEventId extends BaseUUID {
  constructor(id?: string) {
    super(id);
  }
}
