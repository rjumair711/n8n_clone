import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Before anything else: a server that is missing a required setting
    // does not start at all
    const { assertStartupEnvironment } = await import("./lib/startup-checks");
    assertStartupEnvironment();

    await import("../sentry.server.config");

    const { getAdminVerificationWarning } = await import("./lib/admin");
    const warning = getAdminVerificationWarning();
    if (warning) console.warn(warning);

    const { getPrivateNetworkWarnings } = await import("./lib/private-network-allowlist");
    for (const networkWarning of getPrivateNetworkWarnings()) console.warn(networkWarning);

    const { getTurnstileWarning } = await import("./lib/turnstile");
    const turnstileWarning = getTurnstileWarning();
    if (turnstileWarning) console.warn(turnstileWarning);

    // Read when the app was built; an invalid id loads nothing
    const { getAnalyticsWarning } = await import("./config/analytics");
    const analyticsWarning = getAnalyticsWarning({
      NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
      NEXT_PUBLIC_SELF_HOSTED: process.env.NEXT_PUBLIC_SELF_HOSTED,
    });
    if (analyticsWarning) console.warn(analyticsWarning);
  }

  if (process.env.NEXT_RUNTIME === "edge") {
    await import("../sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
