// An email from the platform's admin to every account (Admin → Email).
// No server-only imports: pure rules, tested without a database
// (src/inngest/__test__/testCoreNodes.ts).
//
// Each account gets its own email (no one sees anyone else's address),
// sent through Resend's batch API, BROADCAST_BATCH_SIZE at a time.

import z from "zod";

export const BROADCAST_SUBJECT_MAX = 150;
export const BROADCAST_MESSAGE_MAX = 10000;
// Resend's batch API takes at most 100 emails a call
export const BROADCAST_BATCH_SIZE = 100;
// Resend allows 2 calls a second by default: wait this long between batches
export const BROADCAST_BATCH_PAUSE_MS = 600;
// The send runs inside one request (at most 60 seconds), so it is refused
// above this many recipients instead of stopping half-way
export const BROADCAST_MAX_RECIPIENTS = 5000;

export const BROADCAST_AUDIENCES = ["all", "verified"] as const;
export type BroadcastAudience = (typeof BROADCAST_AUDIENCES)[number];

export const BROADCAST_AUDIENCE_LABELS: Record<BroadcastAudience, string> = {
  all: "Every account",
  verified: "Only accounts with a verified email",
};

export const broadcastSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Give the email a subject")
    .max(BROADCAST_SUBJECT_MAX, `The subject can be at most ${BROADCAST_SUBJECT_MAX} characters`),
  message: z
    .string()
    .trim()
    .min(10, "Write the message")
    .max(BROADCAST_MESSAGE_MAX, `The message can be at most ${BROADCAST_MESSAGE_MAX} characters`),
  audience: z.enum(BROADCAST_AUDIENCES).default("all"),
});

export type BroadcastInput = z.infer<typeof broadcastSchema>;

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// One line, without anything that could add a mail header
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

/** The greeting's name: the account's first name, or none. */
export const greetingName = (name: string | null | undefined) => {
  const first = oneLine(name ?? "").split(/\s+/)[0] ?? "";
  // An email address as a name reads badly in "Hi ...,"
  return first && !first.includes("@") ? first.slice(0, 60) : "";
};

/** The email one account gets. */
export const buildBroadcastEmail = (input: {
  appUrl: string;
  subject: string;
  message: string;
  name?: string | null;
}) => {
  const url = input.appUrl.replace(/\/+$/, "") || "/";
  const name = greetingName(input.name);
  const greeting = name ? `Hi ${name},` : "Hi,";

  return {
    subject: oneLine(input.subject).slice(0, BROADCAST_SUBJECT_MAX),
    text: [
      greeting,
      "",
      input.message,
      "",
      "The RXJ team",
      "",
      `You get this email because you have an RXJ account: ${url}`,
    ].join("\n"),
    html: [
      `<p>${escapeHtml(greeting)}</p>`,
      `<p style="white-space:pre-wrap">${escapeHtml(input.message)}</p>`,
      "<p>The RXJ team</p>",
      `<p style="color:#6b7280;font-size:12px">You get this email because you have an <a href="${escapeHtml(url)}">RXJ</a> account.</p>`,
    ].join(""),
  };
};

/** Splits the recipients into batches for Resend's batch API. */
export const toBatches = <T>(items: T[], size = BROADCAST_BATCH_SIZE): T[][] => {
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) batches.push(items.slice(index, index + size));
  return batches;
};

/** Each address once, ignoring case and spaces; empty ones left out. */
export const uniqueRecipients = <T extends { email: string | null }>(users: T[]) => {
  const seen = new Set<string>();
  const result: (T & { email: string })[] = [];
  for (const user of users) {
    const email = user.email?.trim().toLowerCase();
    if (!email || seen.has(email)) continue;
    seen.add(email);
    result.push({ ...user, email: user.email!.trim() });
  }
  return result;
};
