"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

// The upgrade page is outside the app, so it has its own way to sign out
export const SignOutButton = () => {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() =>
        authClient.signOut({ fetchOptions: { onSuccess: () => router.push("/login") } })
      }
      className="underline underline-offset-4 hover:text-foreground"
    >
      Sign out
    </button>
  );
};
