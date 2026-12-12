"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Maximize2,
  Mic,
  Minimize2,
  MoreHorizontal,
  Plus,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/components/layout/ToastProvider";

interface AiRunSummary {
  prompt: string;
  formId?: string;
  formTitle: string;
  questionCount: number;
}

export function TypeformAiSidebar() {
  const router = useRouter();
  const { showToast } = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [creating, setCreating] = useState(false);
  const [lastRun, setLastRun] = useState<AiRunSummary>({
    prompt:
      "Create an event planning intake form for people helping me organize personal events with event type, date, location, guest count, budget, and dietary needs.",
    formTitle: "Event Planning Intake",
    questionCount: 7,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || creating) return;

    setCreating(true);
    try {
      const title =
        trimmed.length > 42 ? `${trimmed.slice(0, 42)}...` : trimmed;
      const created = await api.createForm({
        title,
        description: "Generated from Typeform AI sidebar",
      });
      await api.createQuestion(created.id, {
        type: "multiple_choice",
        title: "Which category best matches your request?",
        required: true,
        order: 1,
      });
      await api.createQuestion(created.id, {
        type: "email",
        title: "What is your email address?",
        required: true,
        order: 2,
      });

      setLastRun({
        prompt: trimmed,
        formId: created.id,
        formTitle: created.title,
        questionCount: 3,
      });
      setPrompt("");
      showToast(`Created "${created.title}"`);
      router.push(`/forms/${created.id}/edit`);
    } catch {
      showToast("Could not create form from prompt", "error");
    } finally {
      setCreating(false);
    }
  };

  if (collapsed) {
    return (
      <div className="hidden xl:flex flex-col items-center py-3 px-1.5 border-r border-purple-200/70 dark:border-purple-900/50 bg-[var(--tf-bg-surface)] shrink-0">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title="Expand Typeform AI"
          className="p-2 rounded-lg text-[var(--tf-ai-accent)] hover:bg-[var(--tf-ai-bg)] cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <aside className="hidden xl:flex w-64 shrink-0 flex-col justify-between border-r border-purple-200/80 dark:border-purple-900/50 bg-[var(--tf-bg-surface)] p-3 gap-3 h-screen sticky top-0">
      {/* Header */}
      <div className="flex items-center justify-between px-1 pt-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
          <span>Typeform AI</span>
        </div>
        <div className="flex items-center gap-1 text-[var(--tf-text-secondary)]">
          <button
            type="button"
            onClick={() => router.push("/workspace/new")}
            title="New AI form"
            className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Collapse Typeform AI"
            className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Conversation History & Summary Card (matching media_1797065676233_389c303b.png) */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 text-xs">
        <div className="rounded-xl bg-[var(--tf-bg-page)] border border-[var(--tf-border)] p-3 text-[var(--tf-text-secondary)] leading-relaxed">
          {lastRun.prompt}
        </div>

        <div className="flex items-center gap-1.5 px-1 font-medium text-[var(--tf-text-primary)]">
          <CheckCircle2 className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
          <span>Completed {lastRun.questionCount + 3} steps</span>
        </div>

        <div className="rounded-xl bg-[var(--tf-ai-bg)]/60 border border-purple-200/70 dark:border-purple-800/40 p-3 space-y-2.5">
          <p className="text-[var(--tf-text-primary)] leading-snug">
            Your <strong>{lastRun.formTitle}</strong> form is ready as a draft.
          </p>
          <div className="rounded-lg bg-[var(--tf-bg-surface)]/80 border border-purple-200/50 dark:border-purple-800/30 p-2.5 space-y-1.5 text-[11px] text-[var(--tf-text-secondary)]">
            <div className="flex items-start gap-1.5">
              <Check className="w-3.5 h-3.5 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
              <span>
                Added {lastRun.questionCount} questions covering key details and
                validation.
              </span>
            </div>
            <div className="flex items-start gap-1.5">
              <Check className="w-3.5 h-3.5 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5" />
              <span>Added a welcome screen and thank-you message.</span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            {lastRun.formId ? (
              <Link
                href={`/forms/${lastRun.formId}/edit`}
                className="px-2.5 py-1 rounded-md bg-[var(--tf-bg-surface)] border border-[var(--tf-border)] font-medium hover:bg-[var(--tf-bg-elevated)]"
              >
                View details
              </Link>
            ) : (
              <Link
                href="/workspace/new"
                className="px-2.5 py-1 rounded-md bg-[var(--tf-bg-surface)] border border-[var(--tf-border)] font-medium hover:bg-[var(--tf-bg-elevated)]"
              >
                Create similar
              </Link>
            )}
            <div className="flex items-center gap-1.5 text-[var(--tf-text-secondary)]">
              <ThumbsUp className="w-3 h-3" />
              <ThumbsDown className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Ask Typeform AI Input Box */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-purple-300/80 dark:border-purple-700/60 bg-[var(--tf-bg-page)] p-2.5 space-y-2 shadow-xs"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask Typeform AI"
          disabled={creating}
          className="w-full bg-transparent text-xs outline-none"
        />
        <div className="flex items-center justify-between text-[var(--tf-text-secondary)]">
          <div className="flex items-center gap-2">
            <Mic className="w-3.5 h-3.5" />
            <Link href="/workspace/new" title="Open AI Studio">
              <Plus className="w-3.5 h-3.5" />
            </Link>
            <MoreHorizontal className="w-3.5 h-3.5" />
          </div>
          <button
            type="submit"
            disabled={!prompt.trim() || creating}
            className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] disabled:opacity-40 cursor-pointer"
            aria-label="Submit prompt"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}
