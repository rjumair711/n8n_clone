import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  MANAGED_SERVER_OFFER as offer,
  MANAGED_SERVER_CHECKOUT_PATH,
  getManagedServerCheckoutUrl,
} from "@/config/pricing-plans";
import { SELF_HOSTED } from "@/config/self-hosted";
import { getRequestSession } from "@/lib/request-session";
import { loadAccountAccess } from "@/lib/subscription/account-access";
import { TRIAL_DAYS } from "@/lib/subscription/access";
import { SignOutButton } from "./sign-out-button";

export const metadata: Metadata = { title: "Upgrade" };

// Per request: the answer depends on who is signed in and what they paid
export const dynamic = "force-dynamic";

// Where the sidebar's Upgrade button goes, and where every page of the app
// sends an account whose 7-day trial has ended. Outside the app's layout,
// so it still opens then.
export default async function UpgradePage() {
  // A self-hosted server has no trial
  if (SELF_HOSTED) redirect("/workflows");

  const session = await getRequestSession();
  if (!session) redirect("/login");

  const access = await loadAccountAccess(session.user.id);
  const checkoutUrl = getManagedServerCheckoutUrl();

  const heading =
    access.state === "expired"
      ? "Your free trial has ended"
      : access.state === "trial"
        ? `${access.daysLeft} ${access.daysLeft === 1 ? "day" : "days"} left in your free trial`
        : "Your account is upgraded";

  const intro =
    access.state === "expired"
      ? `Your ${TRIAL_DAYS}-day trial is over, so the app and your workflows are paused. Upgrade to pick up where you left off: your workflows, credentials and history are all kept.`
      : access.state === "trial"
        ? "During the trial you can use every node and a selection of templates. Upgrade to keep RXJ after the trial and to use every template."
        : "Thank you. Every node and template is open to you.";

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-xl">
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight">{heading}</h1>
            <p className="mt-4 text-muted-foreground">{intro}</p>
          </div>

          {access.state !== "paid" && (
            <div className="mt-10 flex flex-col rounded-2xl border border-primary bg-background p-6 shadow-lg sm:p-8">
              <h2 className="text-2xl font-semibold">{offer.name}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{offer.description}</p>

              <div className="mt-6 flex items-end gap-1">
                <span className="text-4xl font-bold">{offer.price}</span>
                <span className="mb-1 text-muted-foreground">/month</span>
              </div>

              <ul className="mt-8 space-y-3">
                {offer.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-primary" aria-hidden="true">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>

              {checkoutUrl ? (
                <>
                  {/* Our own route fills in the account's email at Polar's
                      checkout: the payment is linked to the account by it */}
                  <a
                    href={MANAGED_SERVER_CHECKOUT_PATH}
                    className="mt-8 w-full rounded-xl bg-primary px-4 py-3 text-center text-sm font-medium text-primary-foreground transition-all hover:opacity-90"
                  >
                    Upgrade now
                  </a>
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    Pay with {session.user.email}, the email of this account, so the
                    payment unlocks it.
                  </p>
                </>
              ) : (
                <span className="mt-8 w-full cursor-not-allowed rounded-xl border bg-muted px-4 py-3 text-center text-sm font-medium text-muted-foreground">
                  Upgrading is not open yet
                </span>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {access.state !== "expired" && (
              <Link href="/workflows" className="underline underline-offset-4 hover:text-foreground">
                Back to your workflows
              </Link>
            )}
            <Link href="/billing" className="underline underline-offset-4 hover:text-foreground">
              Billing
            </Link>
            <Link href="/contact" className="underline underline-offset-4 hover:text-foreground">
              Questions? Contact us
            </Link>
            <SignOutButton />
          </div>
        </div>
      </div>
    </div>
  );
}
