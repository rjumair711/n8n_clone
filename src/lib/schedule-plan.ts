// When the heartbeat (src/inngest/trigger-heartbeat.ts) looks, and which
// runs it plans. Pure, so it can be tested.

import { isCronDue } from "./schedule-due";

// Inngest counts every run and every step of a function. One job every five
// minutes that uses no steps is about 8,640 a month; a job every minute with
// one step would be 86,400, more than the free plan's 50,000.
export const HEARTBEAT_MINUTES = 5;
export const HEARTBEAT_CRON = `*/${HEARTBEAT_MINUTES} * * * *`;
export const DEFAULT_SCHEDULE = "*/5 * * * *";

const MINUTE_MS = 60_000;
const WINDOW_MS = HEARTBEAT_MINUTES * MINUTE_MS;

/** The minutes one heartbeat is responsible for: its own and the next four. */
export const heartbeatMinutes = (firedAt: number): Date[] => {
  const start = Math.floor(firedAt / WINDOW_MS) * WINDOW_MS;
  return Array.from({ length: HEARTBEAT_MINUTES }, (_, i) => new Date(start + i * MINUTE_MS));
};

/** The expression a Schedule Trigger saved (older nodes call it `interval`). */
export const scheduleExpression = (data: unknown): string => {
  const { cronExpression, interval } = (data ?? {}) as { cronExpression?: string; interval?: string };
  return cronExpression || interval || DEFAULT_SCHEDULE;
};

/**
 * The same for the same workflow and minute, so a heartbeat that is retried
 * queues nothing twice. It is the event's id and the execution's id.
 */
export const scheduledRunId = (workflowId: string, minute: Date) =>
  `sched-${workflowId}-${Math.floor(minute.getTime() / MINUTE_MS)}`;

/** The minutes of the window an expression is due in. Throws on a bad expression. */
export const dueMinutes = (expression: string, minutes: Date[], timeZone?: string | null) =>
  minutes.filter((minute) => isCronDue(expression, minute, timeZone));

/**
 * A run is queued up to four minutes early. Asked again when it starts: the
 * workflow may have been switched off, or its schedule changed, since then.
 */
export const isScheduledRunStillDue = (
  workflow: { active: boolean; timezone: string | null; scheduleData: unknown } | null,
  minute: Date
): boolean => {
  if (!workflow?.active || !workflow.scheduleData) return false;
  try {
    return isCronDue(scheduleExpression(workflow.scheduleData), minute, workflow.timezone);
  } catch {
    return false;
  }
};

/** Starts at another trigger each time, so a slow one does not always starve the same ones. */
export const rotate = <T>(items: T[], firedAt: number): T[] => {
  if (items.length === 0) return [];
  const offset = Math.floor(firedAt / WINDOW_MS) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
};
