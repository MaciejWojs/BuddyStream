import { Fragment } from 'hono/jsx';

import { NICK } from '../domain/value-objects/AlertMessage';

export type AlertProps = { message: string; nick: string };

export function Alert({ message, nick }: AlertProps) {
  return (
    <p class="alert">
      {message.split(NICK).map((part, index) => (
        <Fragment>
          {index > 0 && <strong>{nick}</strong>}
          {part}
        </Fragment>
      ))}
    </p>
  );
}
