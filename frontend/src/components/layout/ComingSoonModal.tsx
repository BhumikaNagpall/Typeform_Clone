"use client";

import React from "react";
import { Sparkles, X } from "lucide-react";

interface ComingSoonModalProps {
  open: boolean;
  title: string;
  description: string;
  badge?: string;
  onClose: () => void;
}

export function ComingSoonModal({
  open,
  title,
  description,
  badge = "Coming Soon",
  onClose,
}: ComingSoonModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-md text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)]"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)] mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{badge}</span>
        </div>

        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-sm text-[var(--tf-text-secondary)] leading-relaxed mb-5">
          {description}
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 transition cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
