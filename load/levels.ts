import exec from 'k6/execution';

const RAMP = __ENV.RAMP ?? '30s';
const HOLD = __ENV.HOLD ?? '2m';
const TREND_STATS = ['count', 'avg', 'med', 'p(95)', 'p(99)', 'max'];

type Values = Record<string, number>;
type Summary = { metrics: Record<string, { type: string; values: Values }>; state: { testRunDurationMs: number } };

/** Climbs through the levels and measures each of them apart, without the climb itself. */
export function climb(levels: number[]) {
  const ramp = seconds(RAMP);
  const step = ramp + seconds(HOLD);
  /**
   * Milliseconds since the start of the scenario, the same for all viewers. Not `Date.now()`: the clock of WSL keeps
   * stepping back by seconds.
   */
  const now = () => exec.scenario.progress * levels.length * step * 1000;

  return {
    level() {
      const elapsed = now() / 1000;
      const current = levels[Math.floor(elapsed / step)];
      return current !== undefined && elapsed % step >= ramp ? String(current) : 'ramp';
    },
    now,
    stages: levels.flatMap((target) => [
      { duration: RAMP, target },
      { duration: HOLD, target }
    ]),
    summaryTrendStats: TREND_STATS,
    /** K6 reports a metric for one tag only when the tag has a threshold. */
    thresholds(limits: Record<string, string[]>) {
      return Object.fromEntries(
        levels.flatMap((level) => Object.entries(limits).map(([metric, limit]) => [`${metric}{level:${level}}`, limit]))
      );
    }
  };
}

/** One row per metric and level, ready for a table in the thesis. */
export function report(name: string, data: Summary) {
  const rows = Object.entries(data.metrics)
    .map(([key, { values }]) => ({ level: key.match(/\{level:(\w+)\}/)?.[1], metric: key.split('{')[0], values }))
    .filter(({ level }) => level !== undefined)
    .map(({ level, metric, values }) =>
      [level, metric, ...[...TREND_STATS, 'rate'].map((stat) => round(values[stat]))].join(',')
    );
  const csv = `${['level', 'metric', ...TREND_STATS, 'rate'].join(',')}\n${rows.join('\n')}\n`;
  return { [`load/results/${name}-${new Date().toISOString().replace(/\W/g, '-')}.csv`]: csv, stdout: `\n${csv}` };
}

function round(value: number | undefined) {
  return value === undefined ? '' : Math.round(value * 1000) / 1000;
}

function seconds(duration: string) {
  const [, amount, unit] = duration.match(/^(\d+)(s|m)$/) ?? [];
  if (!amount) {
    throw new Error(`Write the duration as 30s or 2m, not ${duration}`);
  }
  return Number(amount) * (unit === 'm' ? 60 : 1);
}
