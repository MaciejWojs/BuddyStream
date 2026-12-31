import { type UserSummary } from '@/modules/users/domain/userSummary';
import { type UserId } from '@/modules/users/domain/value-objects/UserId';
import { type Language } from '@/shared/language';

import { type ChatBlock } from '../domain/entities/ChatBlock';
import { chatOverlayTexts } from './chatOverlayTexts';

const UNITS = [
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1]
] as const;

/** Such as `10 min`. */
function formatLength({ createdAt, expiresAt }: ChatBlock, language: Language) {
  const seconds = Math.round((expiresAt.getTime() - createdAt.getTime()) / 1000);
  const [unit, size] = UNITS.find(([, size]) => seconds >= size) ?? UNITS[3];
  return (seconds / size).toLocaleString(language, { maximumFractionDigits: 1, style: 'unit', unit });
}

/** One for each person, so that a new block takes the place of the old one. */
export const blockElementId = (userId: UserId) => `block-${userId.value}`;

type NoticeProps = { language: Language; user: UserSummary };

export function BlockNotice({ block, language, user }: NoticeProps & { block: ChatBlock }) {
  return (
    <li class="message block" id={blockElementId(user.id)} data-sent-at={block.createdAt.toISOString()}>
      <strong>{user.username.value}</strong>
      <span>{chatOverlayTexts[language].blocked(formatLength(block, language))}</span>
    </li>
  );
}

export function ModeratorNotice({ language, user }: NoticeProps) {
  return (
    <li class="message moderator" id={`moderator-${user.id.value}`} data-sent-at={new Date().toISOString()}>
      <strong>{user.username.value}</strong>
      <span>{chatOverlayTexts[language].moderator}</span>
    </li>
  );
}
