import { parseBuffer } from 'music-metadata';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';
import { withoutSoundMetadata } from '@/shared/media/withoutSoundMetadata';

import { AlertKind } from '../domain/AlertKind';
import { AlertError } from '../domain/errors/AlertErrors';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';

const { max_sound_bytes: MAX_SOUND_BYTES, max_sound_seconds: MAX_SOUND_SECONDS } = APP_CONFIG.domain.limits.alerts;

// 320 kbit/s.
const MAX_MP3_BYTES_PER_SECOND = 40_000;

function formatOf(container = '', codec = '') {
  if (container === 'WAVE') {
    return 'wav';
  }
  if (container === 'FLAC') {
    return 'flac';
  }
  return container === 'MPEG' && codec.endsWith('Layer 3') ? 'mp3' : undefined;
}

function clean(sound: Uint8Array) {
  try {
    return withoutSoundMetadata(sound);
  } catch {
    throw new AlertError('alert.sound.invalid');
  }
}

async function prepareSound(sound: Blob) {
  if (sound.size > MAX_SOUND_BYTES) {
    throw new AlertError('alert.sound.too_large');
  }
  // The parser goes through a prepared file for seconds and stops the whole backend, so it gets as little as possible.
  const { content, format: extension } = clean(await sound.bytes());
  if (extension === 'mp3' && content.length > MAX_MP3_BYTES_PER_SECOND * (MAX_SOUND_SECONDS + 1)) {
    // A frame of MP3 starts with 0xff.
    throw new AlertError(content[0] === 0xff ? 'alert.sound.too_long' : 'alert.sound.invalid');
  }
  // Reads the whole file when its header does not say how long it is.
  const { format } = await parseBuffer(content, undefined, { duration: true, skipCovers: true }).catch(() => {
    throw new AlertError('alert.sound.invalid');
  });
  if (formatOf(format.container, format.codec) !== extension || !format.duration) {
    throw new AlertError('alert.sound.invalid');
  }
  // MP3 adds a fraction of a second of silence to a sound that was cut to the limit.
  if (Math.floor(format.duration) > MAX_SOUND_SECONDS) {
    throw new AlertError('alert.sound.too_long');
  }
  return { content, extension, seconds: Math.ceil(format.duration) };
}

export class ChangeAlertSound {
  constructor(
    private readonly alertSettingsRepository: IAlertSettingsRepository,
    private readonly mediaStorage: IMediaStorage
  ) {}

  /** `null` removes the sound. */
  async execute(streamerId: UserId, kind: AlertKind, sound: Blob | null) {
    const stored = sound && (await this.store(streamerId, sound));
    const previous = await this.alertSettingsRepository.change(streamerId, kind, (settings) =>
      settings.changeSound(stored)
    );
    if (previous.soundKey) {
      await this.mediaStorage.delete(previous.soundKey);
    }
    return stored?.key ?? null;
  }

  private async store(streamerId: UserId, sound: Blob) {
    const { content, extension, seconds } = await prepareSound(sound);
    const key = `${mediaKey('alerts', streamerId.value)}.${extension}`;
    await this.mediaStorage.upload(async (file) => {
      await file(key).write(content);
    });
    return { key, seconds };
  }
}
