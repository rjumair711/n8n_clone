"use client";

import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { useEffect } from "react";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <StatusPage
      title="Something went wrong"
      message={`This page could not be shown. Try again; if it keeps happening, tell us under Support.${
        error.digest ? ` Reference: ${error.digest}` : ""
      }`}
    >
      <Button onClick={reset}>Try again</Button>
      <Button asChild variant="outline">
        <Link href="/support">Support</Link>
      </Button>
    </StatusPage>
  );
}
