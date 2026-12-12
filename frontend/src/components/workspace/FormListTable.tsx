"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  GitBranch,
  Globe,
  LayoutGrid,
  MoreHorizontal,
  Plug,
  Share2,
  Trash2,
} from "lucide-react";
import { FormSummary } from "@/types/form";

export interface FormRowActionHandlers {
  onRename: (form: FormSummary) => void;
  onDuplicate: (form: FormSummary) => void;
  onTogglePublish: (form: FormSummary) => void;
  onCopyLink: (form: FormSummary) => void;
  onDelete: (form: FormSummary) => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function FormActionsMenu({
  form,
  handlers,
}: {
  form: FormSummary;
  handlers: FormRowActionHandlers;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] transition cursor-pointer"
        aria-label={`Actions for ${form.title}`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-48 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl py-1.5 z-40 text-sm">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handlers.onCopyLink(form);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)] text-left cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Copy link</span>
            </button>
            <Link
              href={`/forms/${form.id}/edit?tab=content`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
            >
              <Edit3 className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Content</span>
            </Link>
            <Link
              href={`/forms/${form.id}/edit?tab=workflow`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
            >
              <GitBranch className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Workflow</span>
            </Link>
            <Link
              href={`/forms/${form.id}/edit?tab=connect`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
            >
              <Plug className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Connect</span>
            </Link>
            <Link
              href={`/forms/${form.id}/edit?tab=share`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
            >
              <Share2 className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Share</span>
            </Link>
            <Link
              href={`/forms/${form.id}/results`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Results</span>
            </Link>
            <Link
              href={`/preview/${form.id}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
            >
              <Eye className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Preview</span>
            </Link>
            {form.status === "published" && (
              <Link
                href={`/f/${form.slug}`}
                target="_blank"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                <span>Open live form</span>
              </Link>
            )}
            <div className="my-1 border-t border-[var(--tf-border)]" />
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handlers.onRename(form);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)] text-left cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Rename</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handlers.onDuplicate(form);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)] text-left cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handlers.onTogglePublish(form);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)] text-left cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>
                {form.status === "published" ? "Unpublish" : "Publish form"}
              </span>
            </button>
            <div className="my-1 border-t border-[var(--tf-border)]" />
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                handlers.onDelete(form);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function FormListTable({
  forms,
  handlers,
}: {
  forms: FormSummary[];
  handlers: FormRowActionHandlers;
}) {
  return (
    <div className="space-y-1.5">
      <div className="hidden md:grid grid-cols-12 px-4 py-1 text-xs font-medium text-[var(--tf-text-secondary)]">
        <div className="col-span-5">Form</div>
        <div className="col-span-2">Status</div>
        <div className="col-span-1 text-right">Responses</div>
        <div className="col-span-1 text-right">Completed</div>
        <div className="col-span-2 text-right pr-4">Updated</div>
        <div className="col-span-1 text-right">Integrations</div>
      </div>

      {forms.map((form) => (
        <div
          key={form.id}
          className="group rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3.5 py-2.5 grid grid-cols-1 md:grid-cols-12 items-center gap-3 hover:shadow-xs transition"
        >
          <div className="md:col-span-5 flex items-center gap-3 min-w-0">
            <Link
              href={`/forms/${form.id}/edit`}
              className="w-8 h-8 rounded-lg shrink-0 bg-[#5C82A6] text-white/85 flex items-center justify-center shadow-2xs"
              aria-label={`Open ${form.title}`}
            >
              <svg
                viewBox="0 0 20 14"
                fill="none"
                className="w-4 h-3"
                aria-hidden="true"
              >
                <rect
                  x="1"
                  y="1.5"
                  width="6"
                  height="11"
                  rx="2"
                  fill="currentColor"
                  opacity="0.75"
                />
                <circle
                  cx="13.5"
                  cy="7"
                  r="5.2"
                  fill="currentColor"
                  opacity="0.9"
                />
              </svg>
            </Link>
            <div className="min-w-0">
              <Link
                href={`/forms/${form.id}/edit`}
                className="block text-sm font-medium text-[var(--tf-text-primary)] hover:underline truncate"
              >
                {form.title}
              </Link>
            </div>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                form.status === "published"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  form.status === "published"
                    ? "bg-emerald-500"
                    : "bg-neutral-400"
                }`}
              />
              {form.status === "published" ? "Published" : "Draft"}
            </span>
          </div>

          <div className="md:col-span-1 md:text-right text-sm font-medium text-[var(--tf-text-primary)]">
            <Link
              href={`/forms/${form.id}/results`}
              className="hover:underline"
            >
              <span className="md:hidden text-xs font-normal text-[var(--tf-text-secondary)] mr-1">
                Responses:
              </span>
              {form.response_count || "-"}
            </Link>
          </div>

          <div className="md:col-span-1 md:text-right text-sm text-[var(--tf-text-secondary)]">
            <span className="md:hidden text-xs mr-1">Completed:</span>
            {form.completed_count || "-"}
          </div>

          <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2 text-xs text-[var(--tf-text-secondary)] pr-4">
            <span>{formatShortDate(form.updated_at)}</span>
          </div>

          <div className="md:col-span-1 flex items-center justify-end gap-2">
            <Link
              href={`/forms/${form.id}/edit?tab=connect`}
              title="Integrations"
              className="p-1.5 rounded-lg border border-[var(--tf-border)] text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)]"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </Link>
            <FormActionsMenu form={form} handlers={handlers} />
          </div>
        </div>
      ))}
    </div>
  );
}
