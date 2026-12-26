import { NuqsAdapter } from 'nuqs/adapters/next/app'
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TRPCReactProvider } from "@/trpc/client";
import { Toaster } from "@/components/ui/sonner";
import { Provider } from 'jotai';
import { getAppUrl } from "@/lib/app-url";
import { getThemeScript } from "@/config/theme";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Analytics } from "@/features/analytics/components/analytics";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Makes the canonical URL and the Open Graph image addresses absolute
  metadataBase: new URL(getAppUrl()),
  title: "RXJ",
  description: "Affordable AI workflow automation platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The theme's class is set in the browser, before React starts
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: getThemeScript() }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <TRPCReactProvider>
          <NuqsAdapter>
            <Provider>
              {/* Light and dark: the signed-in pages only (src/config/theme.ts) */}
              <ThemeProvider>
                {children}
                <Toaster />
                {/* Google Analytics: hosted app only, never on customers' public pages */}
                <Analytics />
              </ThemeProvider>
            </Provider>
          </NuqsAdapter>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
