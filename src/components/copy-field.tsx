"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** A read-only address with a Copy button. */
export const CopyField = ({ label, value, help }: { label?: string; value: string; help?: React.ReactNode }) => {
  const id = useId();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.");
    }
  };

  return (
    <div className="space-y-2">
      {label && <Label htmlFor={id}>{label}</Label>}
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          readOnly
          className="font-mono text-sm"
          onFocus={(event) => event.target.select()}
        />
        <Button type="button" variant="outline" onClick={copy} aria-label={`Copy ${label ?? "address"}`}>
          {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {help && <p className="text-sm text-muted-foreground">{help}</p>}
    </div>
  );
};
