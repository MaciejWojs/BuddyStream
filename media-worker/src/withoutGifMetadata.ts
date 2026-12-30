const EXTENSION = 0x21;
const IMAGE = 0x2c;
const TRAILER = 0x3b;

const APPLICATION = 0xff;
const GRAPHIC_CONTROL = 0xf9;

/** They say how many times the animation repeats. Other applications keep there XMP or color profiles. */
const LOOPS = new Set(['NETSCAPE2.0', 'ANIMEXTS1.0']);

function colorTableSize(flags: number) {
  return flags & 0x80 ? 3 * 2 ** ((flags & 0x07) + 1) : 0;
}

/** Copies only what the animation needs, so without comments, XMP and whatever follows the end of the picture. */
export function withoutGifMetadata(source: Uint8Array) {
  const gif = Buffer.from(source);
  const afterSubBlocks = (start: number) => {
    let at = start;
    while (gif.readUInt8(at) > 0) {
      at += gif.readUInt8(at) + 1;
    }
    return at + 1;
  };

  let at = 13 + colorTableSize(gif.readUInt8(10));
  const kept = [gif.subarray(0, at)];
  while (gif[at] === IMAGE || gif[at] === EXTENSION) {
    const isImage = gif[at] === IMAGE;
    const end = afterSubBlocks(isImage ? at + 11 + colorTableSize(gif.readUInt8(at + 9)) : at + 2);
    const label = gif[at + 1];
    const isLoop = label === APPLICATION && LOOPS.has(gif.toString('latin1', at + 3, at + 14));
    if (isImage || label === GRAPHIC_CONTROL || isLoop) {
      kept.push(gif.subarray(at, end));
    }
    at = end;
  }
  return Buffer.concat([...kept, Buffer.of(TRAILER)]);
}
