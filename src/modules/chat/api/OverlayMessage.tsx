export type OverlayMessageProps = { body: string; id: string; nick: string; sentAt: string };

export function OverlayMessage({ body, id, nick, sentAt }: OverlayMessageProps) {
  return (
    <li class="message" id={id} data-sent-at={sentAt}>
      <strong>{nick}</strong>
      <span>{body}</span>
    </li>
  );
}
