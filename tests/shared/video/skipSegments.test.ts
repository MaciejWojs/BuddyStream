import { describe, expect, it } from 'bun:test';

import { skipSegments } from '@/shared/video/skipSegments';

const playlist = `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:7
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-PROGRAM-DATE-TIME:2026-01-04T09:07:59.000Z
#EXTINF:6.000,
0.ts
#EXTINF:6.500,
1.ts
#EXT-X-DISCONTINUITY
#EXT-X-PROGRAM-DATE-TIME:2026-01-04T09:09:00.000Z
#EXTINF:4.000,
2.ts
#EXT-X-ENDLIST
`;

const names = (skippedMs: number) => skipSegments(playlist, skippedMs).playlist.match(/^\d\.ts$/gm);

describe('skipSegments', () => {
  it('keeps everything when nothing is skipped', () => {
    expect(skipSegments(playlist, 0)).toEqual({ durationMs: 16_500, playlist });
  });

  it('keeps no segment with a part of what is skipped', () => {
    expect(names(1)).toEqual(['1.ts', '2.ts']);
    expect(names(6_000)).toEqual(['1.ts', '2.ts']);
    expect(names(6_001)).toEqual(['2.ts']);
    expect(names(60_000)).toBeNull();
  });

  it('keeps the tags of the playlist and drops those of the skipped segments', () => {
    expect(skipSegments(playlist, 12_500)).toEqual({
      durationMs: 4_000,
      playlist: `#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:7
#EXT-X-MEDIA-SEQUENCE:0
#EXT-X-PLAYLIST-TYPE:VOD
#EXT-X-DISCONTINUITY
#EXT-X-PROGRAM-DATE-TIME:2026-01-04T09:09:00.000Z
#EXTINF:4.000,
2.ts
#EXT-X-ENDLIST
`
    });
  });
});
