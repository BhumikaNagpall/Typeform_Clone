"use client";

import React, { useState } from "react";
import { FileText, Sparkles, X } from "lucide-react";

interface CreateFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    starterQuestions?: Array<{
      type:
        | "short_text"
        | "long_text"
        | "multiple_choice"
        | "dropdown"
        | "email"
        | "number"
        | "yes_no"
        | "rating"
        | "file_upload";
      title: string;
      required?: boolean;
      settings?: Record<string, unknown>;
    }>;
  }) => Promise<void>;
}

const TEMPLATES = [
  {
    id: "blank",
    name: "Start from scratch",
    description: "Begin with a clean form and add your own questions.",
    defaultTitle: "My new form",
    badge: "Blank",
  },
  {
    id: "feedback",
    name: "Customer Feedback",
    description: "Rating, multiple choice, and open feedback in 4 questions.",
    defaultTitle: "Customer Feedback Survey",
    badge: "Template",
    questions: [
      {
        type: "rating" as const,
        title: "How satisfied are you with our product overall?",
        required: true,
        settings: { max_rating: 5, shape: "star" },
      },
      {
        type: "multiple_choice" as const,
        title: "Which aspect impressed you the most?",
        required: true,
        settings: {
          choices: [
            { id: "c1", label: "Ease of use" },
            { id: "c2", label: "Design & UI" },
            { id: "c3", label: "Speed & reliability" },
            { id: "c4", label: "Customer support" },
          ],
        },
      },
      {
        type: "long_text" as const,
        title: "What is one thing we could improve?",
        required: false,
      },
      {
        type: "email" as const,
        title: "Where can we send a follow-up thank you?",
        required: false,
      },
    ],
  },
  {
    id: "lead",
    name: "Lead Capture & Qualification",
    description: "Collect contact info, team size, and yes/no qualification.",
    defaultTitle: "Product Demo Request",
    badge: "Template",
    questions: [
      {
        type: "short_text" as const,
        title: "First, what's your full name?",
        required: true,
      },
      {
        type: "email" as const,
        title: "What's your work email address?",
        required: true,
      },
      {
        type: "dropdown" as const,
        title: "What is your team size?",
        required: true,
        settings: {
          choices: [
            { id: "s1", label: "1–10 people" },
            { id: "s2", label: "11–50 people" },
            { id: "s3", label: "51–250 people" },
            { id: "s4", label: "250+ people" },
          ],
        },
      },
      {
        type: "yes_no" as const,
        title: "Would you like a personalized live walkthrough?",
        required: true,
      },
    ],
  },
];

export function CreateFormModal({
  open,
  onClose,
  onCreate,
}: CreateFormModalProps) {
  const [selectedId, setSelectedId] = useState("blank");
  const [title, setTitle] = useState("My new form");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const selectedTemplate = TEMPLATES.find((t) => t.id === selectedId) || TEMPLATES[0];

  const handleSelectTemplate = (id: string) => {
    setSelectedId(id);
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (tpl) setTitle(tpl.defaultTitle);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreate({
        title: title.trim() || selectedTemplate.defaultTitle,
        description: description.trim(),
        starterQuestions: selectedTemplate.questions,
      });
      setSelectedId("blank");
      setTitle("My new form");
      setDescription("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--tf-border)]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--tf-ai-accent)]" />
            <h2 className="text-base font-semibold">Create a new form</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--tf-text-secondary)] mb-2">
              Choose starting point
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {TEMPLATES.map((tpl) => {
                const active = tpl.id === selectedId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                      active
                        ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] ring-1 ring-[var(--tf-text-primary)]"
                        : "border-[var(--tf-border)] hover:border-neutral-400"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="p-1.5 rounded-lg bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)]">
                        <FileText className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]">
                        {tpl.badge}
                      </span>
                    </div>
                    <p className="text-sm font-medium leading-snug mb-1">
                      {tpl.name}
                    </p>
                    <p className="text-xs text-[var(--tf-text-secondary)] line-clamp-2">
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Form title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Customer Onboarding Survey"
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Internal note{" "}
                <span className="text-[var(--tf-text-secondary)] font-normal">
                  (optional)
                </span>
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description for your workspace..."
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Creating..." : "Create form"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
