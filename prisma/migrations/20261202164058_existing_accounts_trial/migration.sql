-- No free account any more: a new account gets a 7-day trial when it is
-- made (src/lib/auth.ts), and after it the app is locked until the account
-- upgrades (src/lib/subscription/access.ts).
--
-- Accounts that already exist have no trial date (or one from the trials of
-- long ago, already past). Each free one gets 7 days from when this runs,
-- so nobody is locked out the moment it deploys. Data only, no schema
-- change. Safe to run twice: after the first run every free account has a
-- trial date in the future, so a second run changes nothing. Paid accounts
-- (any plan but FREE) and trials still running are not touched.
UPDATE "user"
SET "trialEndsAt" = CURRENT_TIMESTAMP + INTERVAL '7 days'
WHERE "plan" = 'FREE'
  AND ("trialEndsAt" IS NULL OR "trialEndsAt" < CURRENT_TIMESTAMP);
