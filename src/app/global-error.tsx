"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        {/* The app's own styles may not have loaded: everything is inline */}
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: 24,
            textAlign: "center",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <strong style={{ fontSize: 24 }}>RXJ</strong>
          <h1 style={{ fontSize: 20, margin: 0 }}>Something went wrong</h1>
          <p style={{ margin: 0 }}>Reload the page. If it keeps happening, please contact support.</p>
          {/* A full reload on purpose: the app itself has crashed */}
          <button type="button" onClick={() => window.location.reload()} style={{ padding: "8px 16px" }}>
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
