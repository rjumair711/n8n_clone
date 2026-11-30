import { RxjLogo } from "@/features/marketing/components/rxj-logo";

/** A full page for "not found" and "something went wrong". */
export const StatusPage = ({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children: React.ReactNode;
}) => (
  <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 text-center">
    <RxjLogo height={30} tile />
    <div className="max-w-md space-y-2">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
    <div className="flex flex-wrap justify-center gap-2">{children}</div>
  </main>
);
