"use client";

import React from "react";
import Link from "next/link";
import { Eye, Search, Sparkles, Trash2 } from "lucide-react";
import { FormDetail } from "@/types/form";
import { ResponseListItem } from "@/types/response";
import { getQuestionMeta } from "@/components/builder/questionCatalog";
import { QuestionTypeIcon } from "@/components/builder/AddContentModal";

interface ResponsesTabProps {
  form: FormDetail;
  responses: ResponseListItem[];
  totalCount: number;
  search: string;
  onSearchChange: (val: string) => void;
  onSelectResponse: (id: string) => void;
  onDeleteResponse: (id: string) => void;
  onGenerateTest: () => void;
  generating: boolean;
}

export function ResponsesTab({
  form,
  responses,
  totalCount,
  search,
  onSearchChange,
  onSelectResponse,
  onDeleteResponse,
  onGenerateTest,
  generating,
}: ResponsesTabProps) {
  const previewQuestions = form.questions;

  if (totalCount === 0 && !search) {
    return (
      <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] py-20 px-6 text-center space-y-3">
        <h3 className="text-lg font-semibold">No responses</h3>
        <p className="text-sm text-[var(--tf-text-secondary)] max-w-md mx-auto">
          Share your form to start collecting data, or generate sample responses
          to test your workflow.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href={`/forms/${form.id}/edit?tab=share`}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90"
          >
            Share your form
          </Link>
          <button
            type="button"
            disabled={generating}
            onClick={onGenerateTest}
            className="px-4 py-2 rounded-lg text-sm font-medium border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            {generating ? "Generating..." : "Generate test response"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[var(--tf-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search answers..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
          />
        </div>
        <span className="text-xs text-[var(--tf-text-secondary)]">
          Showing {responses.length} of {totalCount} submission(s)
        </span>
      </div>

      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[var(--tf-bg-page)] border-b border-[var(--tf-border)] text-xs text-[var(--tf-text-secondary)]">
              <tr>
                <th className="px-4 py-3 font-medium whitespace-nowrap">
                  Submitted
                </th>
                {previewQuestions.map((q, idx) => {
                  const meta = getQuestionMeta(q.type);
                  return (
                    <th
                      key={q.id}
                      className="px-4 py-3 font-medium max-w-[220px]"
                      title={q.title}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="inline-flex items-center justify-center w-5 h-5 rounded shrink-0"
                          style={{
                            backgroundColor: meta.badgeBg,
                            color: meta.badgeText,
                          }}
                        >
                          <QuestionTypeIcon type={q.type} className="w-3 h-3" />
                        </span>
                        <span className="truncate">
                          {idx + 1}. {q.title}
                        </span>
                      </div>
                    </th>
                  );
                })}
                <th className="px-4 py-3 font-medium whitespace-nowrap">
                  Device
                </th>
                <th className="px-4 py-3 font-medium text-right whitespace-nowrap">
                  Duration
                </th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--tf-border)]">
              {responses.length === 0 ? (
                <tr>
                  <td
                    colSpan={previewQuestions.length + 4}
                    className="px-4 py-10 text-center text-sm text-[var(--tf-text-secondary)]"
                  >
                    No submissions match &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                responses.map((resp) => (
                  <tr
                    key={resp.id}
                    onClick={() => onSelectResponse(resp.id)}
                    className="hover:bg-[var(--tf-bg-page)]/70 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>
                          {new Date(resp.submitted_at).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {resp.is_test && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                            <Sparkles className="w-2.5 h-2.5" />
                            Test
                          </span>
                        )}
                      </div>
                    </td>

                    {previewQuestions.map((q) => (
                      <td
                        key={q.id}
                        className="px-4 py-3 max-w-[200px] truncate text-[var(--tf-text-secondary)]"
                      >
                        {resp.answers_preview?.[q.id] || "-"}
                      </td>
                    ))}

                    <td className="px-4 py-3 capitalize text-[var(--tf-text-secondary)]">
                      {resp.device_type}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums text-[var(--tf-text-secondary)]">
                      {resp.duration_seconds}s
                    </td>

                    <td
                      className="px-4 py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectResponse(resp.id)}
                        className="p-1.5 rounded hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer mr-1"
                        title="View full response"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteResponse(resp.id)}
                        className="p-1.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-500 cursor-pointer"
                        title="Delete response"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
