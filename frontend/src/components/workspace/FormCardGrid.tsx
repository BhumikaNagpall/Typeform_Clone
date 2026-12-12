"use client";

import React from "react";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { FormSummary } from "@/types/form";
import { FormActionsMenu, FormRowActionHandlers } from "./FormListTable";

export function FormCardGrid({
  forms,
  handlers,
}: {
  forms: FormSummary[];
  handlers: FormRowActionHandlers;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {forms.map((form) => (
        <div
          key={form.id}
          className="group rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 flex flex-col justify-between min-h-[140px] hover:shadow-sm transition"
        >
          {/* Top Row: Form Title + Actions Menu (pure clean white Typeform card) */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-2">
              <Link
                href={`/forms/${form.id}/edit`}
                className="block text-sm font-medium text-[var(--tf-text-primary)] hover:underline line-clamp-2"
              >
                {form.title}
              </Link>
              <Link
                href={`/forms/${form.id}/edit?tab=connect`}
                title="Integrations"
                className="inline-flex p-1.5 rounded-md border border-[var(--tf-border)] text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)]"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </Link>
            </div>

            <FormActionsMenu form={form} handlers={handlers} />
          </div>

          {/* Bottom Row: Subtle Status & Response Count */}
          <div className="pt-4 mt-2 border-t border-[var(--tf-border)]/60 flex items-center justify-between text-xs text-[var(--tf-text-secondary)]">
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                form.status === "published"
                  ? "text-emerald-700 dark:text-emerald-400"
                  : ""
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

            <Link
              href={`/forms/${form.id}/results`}
              className="hover:underline"
            >
              {form.response_count}{" "}
              {form.response_count === 1 ? "response" : "responses"} •{" "}
              {form.question_count} Qs
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
