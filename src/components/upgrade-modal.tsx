"use client"

import Link from "next/link";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";

interface UpgradeModalProps {
    open: boolean,
    onOpenChange: (open: boolean) => void;
    // What was refused, as the server said it (a node only a self-hosted
    // server offers, the monthly run limit...)
    message?: string;
}

// What there is to upgrade to: the managed private server, a server of your
// own with no limits (see /upgrade). Also shown for a template outside the
// free trial.
export const UpgradeModal = ({
    open,
    onOpenChange,
    message,
}: UpgradeModalProps) => {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Upgrade your account</AlertDialogTitle>
                    <AlertDialogDescription>
                        {message || "This needs a self-hosted or managed RXJ server."}{" "}
                        A managed private server has every feature and no limits, set up
                        and looked after for you.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Close</AlertDialogCancel>
                    <AlertDialogAction asChild>
                        <Link href="/upgrade" prefetch={false}>Upgrade</Link>
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
