export type SoundFormat = 'flac' | 'mp3' | 'wav';

const FLAC_STREAM_INFO = 0;
const FLAC_SEEK_TABLE = 3;
const FLAC_LAST_BLOCK = 0x80;

const WAV_CHUNKS = ['data', 'fact', 'fmt '];

/** Leaves out the blocks with tags, covers and data of applications. */
function cleanFlac(flac: Buffer) {
  let at = flac.indexOf('fLaC') + 4;
  const blocks: Buffer[] = [];
  let isLast = false;
  while (!isLast) {
    const header = flac.readUInt8(at);
    const end = at + 4 + flac.readUIntBE(at + 1, 3);
    const type = header & ~FLAC_LAST_BLOCK;
    isLast = header >= FLAC_LAST_BLOCK;
    if (type === FLAC_STREAM_INFO || type === FLAC_SEEK_TABLE) {
      const block = Buffer.from(flac.subarray(at, end));
      block[0] = type;
      blocks.push(block);
    }
    at = end;
  }
  blocks.at(-1)![0]! |= FLAC_LAST_BLOCK;
  return Buffer.concat([Buffer.from('fLaC'), ...blocks, flac.subarray(at)]);
}

/** Leaves out ID3v2 from the beginning, and ID3v1 and APE from the end. */
function cleanMp3(mp3: Buffer) {
  let start = 0;
  while (mp3.toString('latin1', start, start + 3) === 'ID3') {
    // Seven bits in each byte.
    const size = [6, 7, 8, 9].reduce((sum, offset) => sum * 128 + mp3.readUInt8(start + offset), 0);
    const hasFooter = (mp3.readUInt8(start + 5) & 0x10) > 0;
    start += 10 + size + (hasFooter ? 10 : 0);
  }
  let end = mp3.length;
  if (mp3.toString('latin1', end - 128, end - 125) === 'TAG') {
    end -= 128;
  }
  if (mp3.toString('latin1', end - 32, end - 24) === 'APETAGEX') {
    const hasHeader = mp3.readUInt32LE(end - 12) >= 0x80000000;
    end -= mp3.readUInt32LE(end - 20) + (hasHeader ? 32 : 0);
  }
  return mp3.subarray(start, end);
}

/** Leaves out the chunks with a description, such as `LIST`, `bext` and `id3 `. */
function cleanWav(wav: Buffer) {
  const chunks: Buffer[] = [];
  let at = 12;
  while (at + 8 <= wav.length) {
    // A chunk has an even length, but its size may not count the last byte.
    const size = wav.readUInt32LE(at + 4);
    const end = at + 8 + size + (size % 2);
    if (WAV_CHUNKS.includes(wav.toString('latin1', at, at + 4))) {
      chunks.push(wav.subarray(at, end));
    }
    at = end;
  }
  const content = Buffer.concat([Buffer.from('WAVE'), ...chunks]);
  const header = Buffer.from('RIFF\0\0\0\0');
  header.writeUInt32LE(content.length, 4);
  return Buffer.concat([header, content]);
}

const clean = { flac: cleanFlac, mp3: cleanMp3, wav: cleanWav };

/** The sound itself stays the same, bit by bit. */
export function withoutSoundMetadata(sound: Uint8Array, format: SoundFormat) {
  return clean[format](Buffer.from(sound));
}
