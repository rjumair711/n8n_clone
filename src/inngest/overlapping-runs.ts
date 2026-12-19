// The workflow setting "Skip a run while one is still running". No
// server-only imports, so the tests run it.
//
// Two runs that start at the same moment each see the other as running.
// Only the later one may give way, or both would end and nothing would
// run: the earlier start wins, and the smaller id when they started in the
// same millisecond.

export type RunStart = { id: string; startedAt: Date | string };

// A run left as RUNNING by a crash would otherwise block the workflow for
// good. Runs older than this are not counted.
export const OVERLAP_LOOKBACK_MS = 24 * 60 * 60 * 1000;

export const SKIPPED_OVERLAP_MESSAGE =
  "Skipped: an earlier run of this workflow was still running. Turn off \"Skip a run while one is still running\" in the workflow settings to allow runs at the same time.";

const time = (value: Date | string) => new Date(value).getTime();

/** Whether `other` started before `mine` (ties go to the smaller id). */
export const startedBefore = (other: RunStart, mine: RunStart): boolean => {
  const difference = time(other.startedAt) - time(mine.startedAt);
  return difference < 0 || (difference === 0 && other.id < mine.id);
};

/**
 * The earliest run that this one has to give way to, from the workflow's
 * RUNNING executions; null when this run may go on.
 */
export const findEarlierRun = (
  mine: RunStart,
  running: RunStart[],
  now: Date = new Date()
): RunStart | null => {
  const since = now.getTime() - OVERLAP_LOOKBACK_MS;

  const earlier = running
    .filter((run) => run.id !== mine.id)
    .filter((run) => time(run.startedAt) >= since)
    .filter((run) => startedBefore(run, mine))
    .sort((a, b) => (startedBefore(a, b) ? -1 : 1));

  return earlier[0] ?? null;
};
