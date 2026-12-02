// Who may use the hosted app. There is no free account: a new account gets
// a 7-day trial, and after it the app and every workflow run stop until the
// account upgrades (buys the managed private server). A self-hosted server
// has no trial and no lock.
//
// No server-only imports: pure rules, tested without a database
// (src/inngest/__test__/testCoreNodes.ts). The database side is
// src/lib/subscription/account-access.ts.

export const TRIAL_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

// Polar statuses while the customer is still paying (a late payment is
// retried by Polar and keeps access meanwhile)
export const LIVE_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due"] as const;

export type AccessState = "paid" | "trial" | "expired";

// Where an account whose trial has ended is sent
export const UPGRADE_PATH = "/upgrade";

export const TRIAL_ENDED_MESSAGE =
  "Your 7-day free trial has ended. Upgrade your account to keep using RXJ.";

export const TRIAL_ENDED_RUN_MESSAGE =
  "This workflow did not run: the account's 7-day free trial has ended. Upgrade the account to run workflows again.";

export const TRIAL_TEMPLATE_MESSAGE =
  "This template is not part of the free trial. Upgrade your account to use every template.";

/** When a trial that starts now (or at `start`) ends. */
export const trialEndFrom = (start: Date = new Date()) => new Date(start.getTime() + TRIAL_DAYS * DAY_MS);

/**
 * When an account's trial ends: its trialEndsAt, or for an account without
 * one (made by older code while this was being deployed), 7 days after it
 * was made.
 */
export const effectiveTrialEnd = (
  trialEndsAt: Date | string | null | undefined,
  createdAt: Date | string | null | undefined
): Date | null =>
  trialEndsAt ? new Date(trialEndsAt) : createdAt ? trialEndFrom(new Date(createdAt)) : null;

/**
 * paid: a live managed server, an older paid plan, an admin, or a
 * self-hosted server. trial: inside the 7 days. expired: everything else,
 * an account without a trial date too.
 */
export const getAccessState = ({
  selfHosted,
  isAdmin,
  plan,
  trialEndsAt,
  hasLiveManagedServer,
  now = new Date(),
}: {
  selfHosted: boolean;
  isAdmin: boolean;
  plan: string;
  trialEndsAt: Date | string | null | undefined;
  hasLiveManagedServer: boolean;
  now?: Date;
}): AccessState => {
  if (selfHosted || isAdmin || hasLiveManagedServer || plan !== "FREE") return "paid";

  if (trialEndsAt && new Date(trialEndsAt).getTime() > now.getTime()) return "trial";

  return "expired";
};

/** Whole days left in a trial, rounded up (0 once it has ended). */
export const trialDaysLeft = (trialEndsAt: Date | string | null | undefined, now: Date = new Date()) => {
  if (!trialEndsAt) return 0;

  const left = new Date(trialEndsAt).getTime() - now.getTime();

  return left > 0 ? Math.ceil(left / DAY_MS) : 0;
};

// The built-in templates a trial account may use: simple ones, each with a
// few nodes. A paying account may use every template. Templates an admin
// adds are for trial accounts when saved with the FREE plan.
export const TRIAL_TEMPLATE_IDS: ReadonlySet<string> = new Set([
  "tpl_starter_form_to_sheet_with_email_en",
  "tpl_starter_telegram_ai_bot_en",
  "tpl_starter_new_order_alert_telegram_en",
  "tpl_starter_booking_form_to_calendar_en",
  "tpl_starter_appointment_reminders_en",
  "tpl_starter_daily_sales_email_en",
  "tpl_starter_support_faq_bot_en",
  "tpl_starter_document_summary_by_email_en",
  "tpl_starter_low_stock_alert_en",
  "tpl_starter_feedback_negative_alert_en",
]);

// Every template that ships with the app has an id that starts with this
const BUILTIN_TEMPLATE_PREFIX = "tpl_";

/** Whether a trial account may use the template (a paid one may use any). */
export const isTrialTemplate = (template: { id: string; minPlan: string }) =>
  template.id.startsWith(BUILTIN_TEMPLATE_PREFIX)
    ? TRIAL_TEMPLATE_IDS.has(template.id)
    : template.minPlan === "FREE";
