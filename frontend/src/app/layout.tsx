import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeModeProvider } from "@/components/layout/ThemeModeProvider";
import { ToastProvider } from "@/components/layout/ToastProvider";

export const metadata: Metadata = {
  title: "Typeform - Workspaces",
  description:
    "Build interactive, one-question-at-a-time conversational forms, workflows, and analytics.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)] antialiased">
        <ThemeModeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeModeProvider>
      </body>
    </html>
  );
}
