import { IUserRepository } from '@/modules/users/domain/repositories/IUser.repository';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { IDomainEvents } from '@/shared/domain/events/domainEvents';

import { ChatError } from '../../domain/errors/ChatErrors';
import { ChatMessageBody } from '../../domain/value-objects/ChatMessageBody';

/** Shows a message in OBS that nobody has sent, so that the streamer can place the chat before they are live. */
export class TestChatOverlay {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly events: IDomainEvents
  ) {}

  async execute(streamerId: UserId, body: ChatMessageBody) {
    const streamer = await this.userRepository.findById(streamerId);
    if (!streamer) {
      throw new ChatError('chat.user.not_found');
    }
    await this.events.publish('chat.overlay.tested', { body, streamer: streamer.summarize() });
  }
}
