export const MINUTE_MS = 60_000;

export function startOfMinute(time: number) {
  return Math.floor(time / MINUTE_MS) * MINUTE_MS;
}
