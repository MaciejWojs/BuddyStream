import { Fragment } from 'hono/jsx';

import { NICK } from '../domain/value-objects/AlertMessage';

export type AlertProps = { imageUrl?: string; message: string; nick: string; soundUrl?: string; volume?: number };

export function Alert({ imageUrl, message, nick, soundUrl, volume }: AlertProps) {
  return (
    <div class="alert">
      {imageUrl && <img src={imageUrl} alt="" />}
      {soundUrl && <audio src={soundUrl} preload="auto" crossorigin="anonymous" data-volume={volume} />}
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
