import { NodeType } from "@prisma/client";
import { getRequiredPlanForNode } from "@/config/plans";
import prisma from "@/lib/db";
import { userWithAccessWhere } from "@/lib/subscription/account-access";
import {
  dueMinutes,
  HEARTBEAT_CRON,
  heartbeatMinutes,
  scheduledRunId,
  scheduleExpression,
} from "@/lib/schedule-plan";
import { inngest } from "./client";
import { pollGmailTriggers } from "./gmail-trigger";
import { pollRssTriggers } from "./rss-trigger";

// The route may run for 300 s: no new poll is started after this
const POLL_BUDGET_MS = 200_000;

/**
 * Queues the Schedule Trigger runs of the next five minutes. Each event is
 * delayed until its own minute; the engine creates the execution then, after
 * checking that the schedule still applies.
 */
export const planScheduledRuns = async (firedAt: number) => {
  const workflows = await prisma.workflow.findMany({
    // Not the workflows of an account whose trial has ended: no run is queued
    where: {
      active: true,
      nodes: { some: { type: NodeType.SCHEDULE_TRIGGER } },
      user: userWithAccessWhere(),
    },
    select: {
      id: true,
      timezone: true,
      nodes: { where: { type: NodeType.SCHEDULE_TRIGGER }, select: { data: true } },
      user: { select: { plan: true, trialEndsAt: true } },
    },
  });

  const minutes = heartbeatMinutes(firedAt);
  const events = [];

  for (const { id, timezone, nodes, user } of workflows) {
    // Do not start runs that would only fail the plan check
    if (getRequiredPlanForNode(NodeType.SCHEDULE_TRIGGER, user.plan, user.trialEndsAt)) continue;

    const expression = scheduleExpression(nodes[0]?.data);
    let due: Date[];
    try {
      // Read on the workflow's clock (Workflow settings → Time zone)
      due = dueMinutes(expression, minutes, timezone);
    } catch {
      console.error(`Invalid cron expression on workflow ${id}: ${expression}`);
      continue;
    }

    for (const minute of due) {
      const runId = scheduledRunId(id, minute);
      events.push({
        id: runId,
        name: "workflows/execute.workflow",
        // Delivered at this moment; one in the past is delivered at once
        ts: minute.getTime(),
        data: {
          workflowId: id,
          executionId: runId,
          scheduledFor: minute.toISOString(),
          trigger: NodeType.SCHEDULE_TRIGGER,
          InitialData: {
            metadata: {
              triggeredBy: "schedule_heartbeat",
              timestamp: minute.toISOString(),
              interval: expression,
            },
          },
        },
      });
    }
  }

  for (let i = 0; i < events.length; i += 100) {
    await inngest.send(events.slice(i, i + 100));
  }

  return events.length;
};

// Deliberately without steps: each one would count against Inngest's monthly
// executions. Everything here can safely run twice: scheduled runs have a
// fixed id, and the polls remember what they handled.
export const triggerHeartbeat = inngest.createFunction(
  { id: "trigger-heartbeat", retries: 1, concurrency: { limit: 1 } },
  { cron: HEARTBEAT_CRON },
  async ({ event }) => {
    const firedAt = event.ts ?? Date.now();
    const deadline = Date.now() + POLL_BUDGET_MS;

    // Schedules first, and a failing part must not stop the others
    const parts = [
      () => planScheduledRuns(firedAt),
      () => pollGmailTriggers(firedAt, deadline),
      () => pollRssTriggers(firedAt, deadline),
    ];
    const results: unknown[] = [];
    let failure: unknown;

    for (const part of parts) {
      try {
        results.push(await part());
      } catch (error) {
        failure ??= error;
      }
    }

    // Retried once, as a whole
    if (failure) throw failure;

    const [scheduled, gmail, rss] = results;
    return { scheduled, gmail, rss };
  }
);
