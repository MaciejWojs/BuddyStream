import { Fragment } from 'hono/jsx';

import { NICK } from '../domain/value-objects/AlertMessage';

export type AlertProps = { imageUrl?: string; message: string; nick: string };

export function Alert({ imageUrl, message, nick }: AlertProps) {
  return (
    <div class="alert">
      {imageUrl && <img src={imageUrl} alt="" />}
      <p>
        {message.split(NICK).map((part, index) => (
          <Fragment>
            {index > 0 && <strong>{nick}</strong>}
            {part}
          </Fragment>
        ))}
      </p>
    </div>
  );
}
