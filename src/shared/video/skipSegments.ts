const SEGMENT_TAG = /^#EXT(INF:|-X-(BYTERANGE:|DATERANGE:|DISCONTINUITY$|GAP$|PROGRAM-DATE-TIME:))/;

/** Leaves out of an HLS media playlist the segments that start before `skippedMs`. */
export function skipSegments(playlist: string, skippedMs: number) {
  const kept: string[] = [];
  let durationMs = 0;
  let startMs = 0;
  let tags: string[] = [];
  let segmentMs = 0;
  for (const line of playlist.split(/\r?\n/)) {
    if (SEGMENT_TAG.test(line)) {
      tags.push(line);
      segmentMs = line.startsWith('#EXTINF:') ? Number.parseFloat(line.slice('#EXTINF:'.length)) * 1_000 : segmentMs;
    } else if (line === '' || line.startsWith('#')) {
      kept.push(line);
    } else {
      if (startMs >= skippedMs) {
        kept.push(...tags, line);
        durationMs += segmentMs;
      }
      startMs += segmentMs;
      tags = [];
    }
  }
  return { durationMs: Math.round(durationMs), playlist: kept.join('\n') };
}
