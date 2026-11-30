"use client";

import type { CredentialType } from "@prisma/client";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTRPC } from "@/trpc/client";

/**
 * Under a node's credential list: opens the form for that kind of credential
 * in a new tab, so the node's settings and the canvas stay as they are. The
 * list is read again when the user comes back.
 */
export const AddCredentialLink = ({ type }: { type: CredentialType }) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const opened = useRef(false);

  useEffect(() => {
    const refresh = () => {
      if (!opened.current) return;
      queryClient.invalidateQueries(trpc.credentials.getByType.queryFilter());
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [queryClient, trpc]);

  return (
    <a
      href={`/credentials/new?type=${type}`}
      target="_blank"
      rel="noopener"
      className="inline-block text-sm underline underline-offset-4"
      onClick={() => {
        opened.current = true;
      }}
    >
      Add a credential (opens a new tab)
    </a>
  );
};
