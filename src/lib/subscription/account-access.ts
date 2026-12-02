import "server-only";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/db";
import { getAdminEmails, isAdmin } from "@/lib/admin";
import { SELF_HOSTED } from "@/config/self-hosted";
import { claimManagedServers } from "@/lib/managed-servers";
import {
  effectiveTrialEnd,
  getAccessState,
  LIVE_SUBSCRIPTION_STATUSES,
  TRIAL_DAYS,
  trialDaysLeft,
  type AccessState,
} from "./access";

// The database side of src/lib/subscription/access.ts

export type AccountAccess = {
  state: AccessState;
  trialEndsAt: Date | null;
  daysLeft: number;
};

const LIVE_SERVER: Prisma.ManagedServerWhereInput = {
  status: { in: [...LIVE_SUBSCRIPTION_STATUSES] },
};

/** Whether an account may use the app and run workflows, and its trial. */
export const loadAccountAccess = async (userId: string): Promise<AccountAccess> => {
  if (SELF_HOSTED) return { state: "paid", trialEndsAt: null, daysLeft: 0 };

  const [user, linkedServer] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        plan: true,
        trialEndsAt: true,
        createdAt: true,
        email: true,
        emailVerified: true,
      },
    }),
    prisma.managedServer.findFirst({ where: { userId, ...LIVE_SERVER }, select: { id: true } }),
  ]);

  if (!user) return { state: "expired", trialEndsAt: null, daysLeft: 0 };

  let liveServer = linkedServer;

  // Just paid: Polar's webhook saved the subscription under the address
  // paid with, not yet linked to the account. It is linked now (a verified
  // address only, the same rule as Settings → Private server), so the
  // account is unlocked as soon as the buyer comes back from the checkout.
  if (!liveServer && user.emailVerified) {
    liveServer = await prisma.managedServer.findFirst({
      where: { userId: null, customerEmail: user.email.trim().toLowerCase(), ...LIVE_SERVER },
      select: { id: true },
    });

    if (liveServer) await claimManagedServers(user);
  }

  const trialEndsAt = effectiveTrialEnd(user.trialEndsAt, user.createdAt);

  const state = getAccessState({
    selfHosted: false,
    isAdmin: isAdmin(user),
    plan: user.plan,
    trialEndsAt,
    hasLiveManagedServer: !!liveServer,
  });

  return { state, trialEndsAt, daysLeft: trialDaysLeft(trialEndsAt) };
};

/**
 * The same rule as a filter on users, for the code that finds workflows to
 * run (webhooks, schedules, polls): the workflows of an account whose trial
 * has ended are left out, so they start no run at all.
 */
export const userWithAccessWhere = (now: Date = new Date()): Prisma.UserWhereInput => {
  if (SELF_HOSTED) return {};

  const admins = getAdminEmails();

  return {
    OR: [
      { plan: { not: "FREE" } },
      { trialEndsAt: { gt: now } },
      // No trial date: 7 days from when the account was made
      { trialEndsAt: null, createdAt: { gt: new Date(now.getTime() - TRIAL_DAYS * 24 * 60 * 60 * 1000) } },
      { managedServers: { some: LIVE_SERVER } },
      ...(admins.length > 0
        ? [{ email: { in: admins, mode: "insensitive" as const }, emailVerified: true }]
        : []),
    ],
  };
};
