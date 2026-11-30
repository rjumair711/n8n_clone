import Link from "next/link";
import { StatusPage } from "@/components/status-page";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <StatusPage title="Page not found" message="This page does not exist, or it was moved or deleted.">
      <Button asChild>
        <Link href="/workflows">Go to workflows</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/">Home</Link>
      </Button>
    </StatusPage>
  );
}
