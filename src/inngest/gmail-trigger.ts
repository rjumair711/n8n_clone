import { type gmail_v1, google } from "googleapis";
import { NodeType, type Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { userWithAccessWhere } from "@/lib/subscription/account-access";
import { getGoogleAuthFromCredential } from "@/lib/google-oauth";
import { getRequiredPlanForNode } from "@/config/plans";
import { summarizeMessage } from "@/features/executions/components/gmail/executor";
import { rotate } from "@/lib/schedule-plan";
import { startWorkflowExecution } from "./utils";

type GmailTriggerData = {
  credentialId?: string;
  // Gmail search syntax, e.g. "is:unread from:orders@example.com"
  query?: string;
  pollMinutes?: string;
};

type GmailTriggerState = {
  // Messages received after this moment are new. It stays where it is while
  // messages are still waiting for a later poll.
  lastCheckedAt?: number;
  // Ids already handled, because Gmail's "after:" filter is only to the second
  seenIds?: string[];
};

// How many messages one poll starts runs for; the rest wait for the next
export const GMAIL_MESSAGES_PER_POLL = 50;
// Gmail limits how much one mailbox may be read per second
const MESSAGES_AT_ONCE = 10;
const MAX_SEEN_IDS = 1000;
// Looks a little further back than the last poll so nothing is missed
const OVERLAP_SECONDS = 120;
// Only ids are listed, so a burst of mail can be listed whole
const LIST_PAGE_SIZE = 100;
const MAX_LISTED_IDS = 500;

/**
 * Which of the listed messages a poll handles: the oldest ones that were
 * not handled before, oldest first. Gmail lists the newest message first.
 * `waiting` is how many are left for the next polls.
 */
export const pickGmailBatch = (
  listedIds: string[],
  seenIds: Iterable<string>,
  limit = GMAIL_MESSAGES_PER_POLL
): { batch: string[]; waiting: number } => {
  const seen = new Set(seenIds);
  const unseen = [...new Set(listedIds)].filter((id) => !seen.has(id));
  const batch = unseen.slice(-limit).reverse();

  return { batch, waiting: unseen.length - batch.length };
};

/**
 * What a poll remembers. Only the messages it handled are marked as seen,
 * so the ones that are waiting are found again. While any are waiting the
 * "new since" moment does not move, or the next poll would no longer ask
 * Gmail for them.
 */
export const nextGmailTriggerState = ({
  state,
  handledIds,
  waiting,
  now,
}: {
  state: GmailTriggerState;
  handledIds: string[];
  waiting: boolean;
  now: number;
}): GmailTriggerState => ({
  lastCheckedAt: waiting ? state.lastCheckedAt : now,
  seenIds: [...new Set([...handledIds, ...(state.seenIds ?? [])])].slice(
    0,
    MAX_SEEN_IDS
  ),
});

/**
 * Checks one Gmail Trigger node for new mail and starts a run per message.
 * The first poll only records the time: mail that was already in the inbox
 * when the workflow was activated does not start runs.
 */
const pollGmailTrigger = async ({
  workflowId,
  userId,
  nodeId,
  data,
  now,
}: {
  workflowId: string;
  userId: string;
  nodeId: string;
  data: GmailTriggerData;
  now: number;
}) => {
  if (!data.credentialId) return { skipped: "no credential" };

  const existing = await prisma.triggerState.findUnique({ where: { nodeId } });
  const state = (existing?.state ?? {}) as GmailTriggerState;

  const saveState = (next: GmailTriggerState) =>
    prisma.triggerState.upsert({
      where: { nodeId },
      create: { nodeId, workflowId, state: next as Prisma.InputJsonValue },
      update: { workflowId, state: next as Prisma.InputJsonValue },
    });

  if (!state.lastCheckedAt) {
    await saveState({ lastCheckedAt: now, seenIds: [] });
    return { started: 0, firstPoll: true };
  }

  const pollMinutes = Math.max(Number(data.pollMinutes) || 1, 1);
  // The heartbeat is not exact to the second. With messages waiting from an
  // earlier poll this is always due, so the next heartbeat handles them.
  if (now - state.lastCheckedAt < pollMinutes * 60_000 - 10_000) {
    return { skipped: "not due" };
  }

  const credential = await prisma.credential.findUnique({
    where: { id: data.credentialId, userId },
  });
  if (!credential) return { skipped: "credential not found" };

  const gmail = google.gmail({
    version: "v1",
    auth: getGoogleAuthFromCredential("Gmail Trigger", credential.value),
  });

  const after = Math.floor(state.lastCheckedAt / 1000) - OVERLAP_SECONDS;

  const q = `${(data.query || "").trim()} after:${after}`.trim();

  // Newest first
  const listedIds: string[] = [];
  let pageToken: string | undefined;

  do {
    const list = await gmail.users.messages.list({
      userId: "me",
      q,
      maxResults: LIST_PAGE_SIZE,
      pageToken,
    });

    for (const entry of list.data.messages ?? []) {
      if (entry.id) listedIds.push(entry.id);
    }

    pageToken = list.data.nextPageToken ?? undefined;
  } while (pageToken && listedIds.length < MAX_LISTED_IDS);

  const { batch, waiting } = pickGmailBatch(listedIds, state.seenIds ?? []);

  const messages: gmail_v1.Schema$Message[] = [];

  for (let i = 0; i < batch.length; i += MESSAGES_AT_ONCE) {
    const part = await Promise.all(
      batch
        .slice(i, i + MESSAGES_AT_ONCE)
        .map((id) => gmail.users.messages.get({ userId: "me", id, format: "full" }))
    );
    messages.push(...part.map((message) => message.data));
  }

  // Oldest first, and only mail that arrived since the last poll: the
  // search above also returns the overlap
  const fresh = messages
    .filter(
      (message) =>
        Number(message.internalDate ?? 0) >= state.lastCheckedAt! - 1000
    )
    .sort((a, b) => Number(a.internalDate ?? 0) - Number(b.internalDate ?? 0));

  for (const message of fresh) {
    await startWorkflowExecution({
      workflowId,
      trigger: NodeType.GMAIL_TRIGGER,
      initialData: { gmail: summarizeMessage(message) },
      dedupeKey: message.id,
    });
  }

  // The whole batch is done with: a message of it either started a run or
  // is older than this trigger. Messages beyond the batch are not marked.
  await saveState(
    nextGmailTriggerState({
      state,
      handledIds: batch,
      // Also when Gmail had more pages than were listed
      waiting: waiting > 0 || !!pageToken,
      now,
    })
  );

  return { started: fresh.length, waiting };

};

// Gmail has no push without a Pub/Sub topic, so new mail is found by
// polling, the same way n8n's Gmail Trigger does it. Called by the heartbeat
// (trigger-heartbeat.ts) every five minutes; triggers not reached before the
// deadline stay due for the next one.
export const pollGmailTriggers = async (now: number, deadline: number) => {
  const nodes = await prisma.node.findMany({
    where: {
      type: NodeType.GMAIL_TRIGGER,
      // Not the workflows of an account whose trial has ended
      workflow: { active: true, user: userWithAccessWhere() },
    },
    select: {
      id: true,
      data: true,
      workflowId: true,
      workflow: {
        select: {
          userId: true,
          user: { select: { plan: true, trialEndsAt: true } },
        },
      },
    },
  });

  const triggers = nodes
    .filter(
      (node) =>
        !getRequiredPlanForNode(
          NodeType.GMAIL_TRIGGER,
          node.workflow.user.plan,
          node.workflow.user.trialEndsAt
        )
    )
    .map((node) => ({
      nodeId: node.id,
      workflowId: node.workflowId,
      userId: node.workflow.userId,
      data: (node.data ?? {}) as GmailTriggerData,
    }));

  const results: Record<string, unknown> = {};

  for (const trigger of rotate(triggers, now)) {
    if (Date.now() >= deadline) break;

    try {
      results[trigger.nodeId] = await pollGmailTrigger({ ...trigger, now });
    } catch (error) {
      // One broken mailbox must not stop the others
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error(`Gmail trigger ${trigger.nodeId} failed:`, message);
      results[trigger.nodeId] = { error: message };
    }
  }

  return results;
};
