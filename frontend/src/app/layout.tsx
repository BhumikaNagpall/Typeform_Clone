import type { Metadata } from "next";
import "./globals.css";
import { ThemeModeProvider } from "@/components/layout/ThemeModeProvider";
import { ToastProvider } from "@/components/layout/ToastProvider";

export const metadata: Metadata = {
  title: "Typeform — Conversational Form Builder",
  description:
    "Build interactive, one-question-at-a-time conversational forms, workflows, and analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)]">
        <ThemeModeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeModeProvider>
      </body>
    </html>
  );
}
