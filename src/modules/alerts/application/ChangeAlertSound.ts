import { parseBuffer } from 'music-metadata';

import { APP_CONFIG } from '@/config/compilation-time/APP_CONFIG';
import { UserId } from '@/modules/users/domain/value-objects/UserId';
import { type IMediaStorage } from '@/shared/media/IMediaStorage';
import { mediaKey } from '@/shared/media/mediaKey';
import { type SoundFormat, withoutSoundMetadata } from '@/shared/media/withoutSoundMetadata';

import { AlertKind } from '../domain/AlertKind';
import { AlertError } from '../domain/errors/AlertErrors';
import { IAlertSettingsRepository } from '../domain/repositories/IAlertSettings.repository';

const { max_sound_bytes: MAX_SOUND_BYTES, max_sound_seconds: MAX_SOUND_SECONDS } = APP_CONFIG.domain.limits.alerts;

function extensionOf(container = '', codec = ''): SoundFormat | undefined {
  if (container === 'WAVE') {
    return 'wav';
  }
  if (container === 'FLAC') {
    return 'flac';
  }
  return container === 'MPEG' && codec.endsWith('Layer 3') ? 'mp3' : undefined;
}

async function prepareSound(sound: Blob) {
  if (sound.size > MAX_SOUND_BYTES) {
    throw new AlertError('alert.sound.too_large');
  }
  const content = await sound.bytes();
  // Reads the whole file when its header does not say how long it is.
  const { format } = await parseBuffer(content, undefined, { duration: true, skipCovers: true }).catch(() => {
    throw new AlertError('alert.sound.invalid');
  });
  const extension = extensionOf(format.container, format.codec);
  if (!extension || !format.duration) {
    throw new AlertError('alert.sound.invalid');
  }
  // MP3 adds a fraction of a second of silence to a sound that was cut to the limit.
  if (Math.floor(format.duration) > MAX_SOUND_SECONDS) {
    throw new AlertError('alert.sound.too_long');
  }
  try {
    return { content: withoutSoundMetadata(content, extension), extension, seconds: Math.ceil(format.duration) };
  } catch {
    throw new AlertError('alert.sound.invalid');
  }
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
