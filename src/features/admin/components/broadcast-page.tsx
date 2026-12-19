"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { KeyRoundIcon, MailIcon, SendIcon } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
    BROADCAST_AUDIENCES,
    BROADCAST_AUDIENCE_LABELS,
    BROADCAST_MESSAGE_MAX,
    BROADCAST_SUBJECT_MAX,
    broadcastSchema,
    type BroadcastAudience,
} from "@/lib/admin-broadcast";
import { useTRPC } from "@/trpc/client";

// Admin → Email: write one email and send it to every account
export const BroadcastPage = () => {
    const trpc = useTRPC();
    const { data, isLoading } = useQuery(trpc.admin.broadcastAudience.queryOptions());
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [audience, setAudience] = useState<BroadcastAudience>("all");
    const [confirming, setConfirming] = useState(false);

    const send = useMutation(
        trpc.admin.broadcast.mutationOptions({
            onSuccess: (result, variables) => {
                if (variables.test) {
                    if (result.sent) toast.success(`Test sent to ${data?.adminEmail ?? "you"}`);
                    else toast.error(`The test was not sent: ${result.error ?? "unknown error"}`);
                    return;
                }
                if (!result.failed) {
                    toast.success(`Sent to ${result.sent} ${result.sent === 1 ? "account" : "accounts"}`);
                    setSubject("");
                    setMessage("");
                } else {
                    toast.error(
                        `Sent to ${result.sent} of ${result.total}. ${result.failed} not sent: ${result.error ?? "unknown error"}`
                    );
                }
            },
            onError: (error) => toast.error(error.message),
        })
    );

    if (isLoading || !data) return <Skeleton className="h-96 rounded-xl" />;

    const count = audience === "verified" ? data.verified : data.all;
    const valid = broadcastSchema.safeParse({ subject, message, audience });
    const problem = valid.success ? null : valid.error.issues[0]?.message;
    const blocked = !data.canAct || !data.canSend;
    const tooMany = count > data.max;

    const submit = (test: boolean) =>
        send.mutate({ subject, message, audience, test, sendId: crypto.randomUUID() });

    return (
        <Card className="shadow-none">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <MailIcon className="size-4" /> Email every account
                </CardTitle>
                <CardDescription>
                    Each account gets its own copy, so no one sees anyone else&apos;s address. Plain text: line
                    breaks are kept.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!data.canAct && (
                    <p className="flex items-center gap-2 rounded-md border bg-muted/40 p-3 text-sm">
                        <KeyRoundIcon className="size-4 shrink-0" />
                        <span>
                            Sending needs two-factor authentication on your account.{" "}
                            <Link href="/settings" className="underline">
                                Turn it on in Settings
                            </Link>
                            .
                        </span>
                    </p>
                )}
                {!data.canSend && (
                    <p className="rounded-md border border-destructive/50 p-3 text-sm text-destructive">
                        Email cannot be sent: <code>RESEND_API_KEY</code> is not set on this server.
                    </p>
                )}

                <div className="space-y-2">
                    <Label htmlFor="broadcast-subject">Subject</Label>
                    <Input
                        id="broadcast-subject"
                        value={subject}
                        maxLength={BROADCAST_SUBJECT_MAX}
                        onChange={(event) => setSubject(event.target.value)}
                        placeholder="New in RXJ: ..."
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="broadcast-message">Message</Label>
                    <Textarea
                        id="broadcast-message"
                        value={message}
                        maxLength={BROADCAST_MESSAGE_MAX}
                        onChange={(event) => setMessage(event.target.value)}
                        rows={12}
                        placeholder="What you want to tell everyone. It starts with “Hi <first name>,” and ends with “The RXJ team”."
                    />
                    <p className="text-right text-xs text-muted-foreground">
                        {message.length} / {BROADCAST_MESSAGE_MAX}
                    </p>
                </div>

                <div className="space-y-2">
                    <Label>Send to</Label>
                    <RadioGroup
                        value={audience}
                        onValueChange={(value) => setAudience(value as BroadcastAudience)}
                        className="gap-2"
                    >
                        {BROADCAST_AUDIENCES.map((value) => (
                            <div key={value} className="flex items-center gap-2">
                                <RadioGroupItem value={value} id={`broadcast-${value}`} />
                                <Label htmlFor={`broadcast-${value}`} className="font-normal">
                                    {BROADCAST_AUDIENCE_LABELS[value]} ({value === "verified" ? data.verified : data.all})
                                </Label>
                            </div>
                        ))}
                    </RadioGroup>
                    {tooMany && (
                        <p className="text-sm text-destructive">
                            This page sends to at most {data.max} accounts at once.
                        </p>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        onClick={() => setConfirming(true)}
                        disabled={blocked || !valid.success || !count || tooMany || send.isPending}
                    >
                        <SendIcon className="size-4" />
                        {send.isPending && !send.variables?.test
                            ? "Sending..."
                            : `Send to ${count} ${count === 1 ? "account" : "accounts"}`}
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => submit(true)}
                        disabled={blocked || !valid.success || send.isPending}
                    >
                        {send.isPending && send.variables?.test ? "Sending test..." : "Send me a test"}
                    </Button>
                    {(subject || message) && problem && <span className="text-xs text-muted-foreground">{problem}</span>}
                </div>
            </CardContent>

            <AlertDialog open={confirming} onOpenChange={setConfirming}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Send this email to {count} {count === 1 ? "account" : "accounts"}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            &ldquo;{subject.trim()}&rdquo; goes out now and cannot be taken back.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => submit(false)}>Send now</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
};
