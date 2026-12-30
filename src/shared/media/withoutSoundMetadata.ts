const FLAC_STREAM_INFO = 0;
const FLAC_SEEK_TABLE = 3;
const FLAC_LAST_BLOCK = 0x80;

const ID3 = 0x494433;

const WAV_CHUNKS = ['data', 'fact', 'fmt '];

/** Leaves out ID3v2, also when there is more than one. */
function withoutId3(sound: Buffer) {
  let start = 0;
  while (start + 10 <= sound.length && sound.readUIntBE(start, 3) === ID3) {
    // Seven bits in each byte.
    const size = [6, 7, 8, 9].reduce((sum, offset) => sum * 128 + sound.readUInt8(start + offset), 0);
    const hasFooter = (sound.readUInt8(start + 5) & 0x10) > 0;
    start += 10 + size + (hasFooter ? 10 : 0);
  }
  return sound.subarray(start);
}

/** Leaves out the blocks with tags, covers and data of applications, and those that repeat. */
function cleanFlac(flac: Buffer) {
  let at = 4;
  const blocks = new Map<number, Buffer>();
  let isLast = false;
  while (!isLast) {
    const header = flac.readUInt8(at);
    const end = at + 4 + flac.readUIntBE(at + 1, 3);
    const type = header & ~FLAC_LAST_BLOCK;
    isLast = header >= FLAC_LAST_BLOCK;
    if ((type === FLAC_STREAM_INFO || type === FLAC_SEEK_TABLE) && !blocks.has(type)) {
      const block = Buffer.from(flac.subarray(at, end));
      block[0] = type;
      blocks.set(type, block);
    }
    at = end;
  }
  const kept = [...blocks.values()];
  kept.at(-1)![0]! |= FLAC_LAST_BLOCK;
  return Buffer.concat([Buffer.from('fLaC'), ...kept, flac.subarray(at)]);
}

/** Leaves out ID3v1 and APE from the end. */
function cleanMp3(mp3: Buffer) {
  let end = mp3.length;
  if (mp3.toString('latin1', end - 128, end - 125) === 'TAG') {
    end -= 128;
  }
  if (mp3.toString('latin1', end - 32, end - 24) === 'APETAGEX') {
    const hasHeader = mp3.readUInt32LE(end - 12) >= 0x80000000;
    end -= mp3.readUInt32LE(end - 20) + (hasHeader ? 32 : 0);
  }
  return mp3.subarray(0, end);
}

/** Leaves out the chunks with a description, such as `LIST`, `bext` and `id3 `, and those that repeat. */
function cleanWav(wav: Buffer) {
  const chunks = new Map<string, Buffer>();
  let at = 12;
  while (at + 8 <= wav.length) {
    // A chunk has an even length, but its size may not count the last byte.
    const size = wav.readUInt32LE(at + 4);
    const end = at + 8 + size + (size % 2);
    const name = wav.toString('latin1', at, at + 4);
    if (WAV_CHUNKS.includes(name) && !chunks.has(name)) {
      chunks.set(name, wav.subarray(at, end));
    }
    at = end;
  }
  const content = Buffer.concat([Buffer.from('WAVE'), ...chunks.values()]);
  const header = Buffer.from('RIFF\0\0\0\0');
  header.writeUInt32LE(content.length, 4);
  return Buffer.concat([header, content]);
}

/**
 * The sound itself stays the same, bit by bit. The format is only a guess: a file that is neither WAV nor FLAC may be
 * anything, not only MP3.
 */
export function withoutSoundMetadata(file: Uint8Array) {
  const sound = withoutId3(Buffer.from(file));
  if (sound.toString('latin1', 0, 4) === 'fLaC') {
    return { content: cleanFlac(sound), format: 'flac' };
  }
  if (sound.toString('latin1', 0, 4) === 'RIFF') {
    return { content: cleanWav(sound), format: 'wav' };
  }
  return { content: cleanMp3(sound), format: 'mp3' };
}
