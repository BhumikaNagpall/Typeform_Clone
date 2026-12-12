"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";
import { FormAnalytics } from "@/types/response";
import { getQuestionMeta } from "@/components/builder/questionCatalog";
import { QuestionTypeIcon } from "@/components/builder/AddContentModal";

export function SummaryTab({ analytics }: { analytics: FormAnalytics }) {
  const [unit, setUnit] = useState<"percent" | "count">("percent");
  const totalSubmissions = analytics.performance.submissions;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            Response summary
          </h2>
          <p className="text-xs text-[var(--tf-text-secondary)] mt-0.5">
            {totalSubmissions}{" "}
            {totalSubmissions === 1 ? "submission" : "submissions"} summarized
            across {analytics.question_summaries.length}{" "}
            {analytics.question_summaries.length === 1
              ? "question"
              : "questions"}
            .
          </p>
        </div>

        {/* # / % Toggle matching Typeform Response summary */}
        <div className="inline-flex rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setUnit("count")}
            className={`px-3 py-1 rounded-md cursor-pointer transition ${
              unit === "count"
                ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`}
          >
            #
          </button>
          <button
            type="button"
            onClick={() => setUnit("percent")}
            className={`px-3 py-1 rounded-md cursor-pointer transition ${
              unit === "percent"
                ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`}
          >
            %
          </button>
        </div>
      </div>

      {analytics.question_summaries.length === 0 ? (
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-10 text-center text-sm text-[var(--tf-text-secondary)]">
          No question summaries available yet.
        </div>
      ) : (
        <div className="space-y-4">
          {analytics.question_summaries.map((item) => {
            const meta = getQuestionMeta(item.type);
            const denominator = Math.max(totalSubmissions, item.total_answers);
            return (
              <div
                key={item.question_id}
                className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold border border-[var(--tf-border)]"
                        style={{
                          backgroundColor: meta.badgeBg,
                          color: meta.badgeText,
                        }}
                      >
                        <QuestionTypeIcon type={item.type} className="w-3 h-3" />
                        <span>{item.order + 1}</span>
                      </span>
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                    </div>
                    <p className="text-xs text-[var(--tf-text-secondary)]">
                      {item.total_answers} out of {denominator}{" "}
                      {denominator === 1 ? "person" : "people"} answered this
                      question
                    </p>
                  </div>

                  {item.average !== null && (
                    <div className="px-3.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-right">
                      <p className="text-[11px] text-[var(--tf-text-secondary)]">
                        Average
                      </p>
                      <p className="text-lg font-semibold inline-flex items-center gap-1 tabular-nums">
                        <span>{item.average}</span>
                        {item.type === "rating" && (
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        )}
                      </p>
                    </div>
                  )}
                </div>

                {/* Choice / Rating / YesNo Distribution Bars */}
                {item.distribution.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {item.distribution.map((bucket) => (
                      <div key={bucket.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium truncate pr-4">
                            {bucket.label}
                          </span>
                          <span className="text-[var(--tf-text-secondary)] tabular-nums shrink-0 font-medium">
                            {unit === "percent"
                              ? `${bucket.percentage.toFixed(1)}%`
                              : `${bucket.count}`}{" "}
                            <span className="opacity-70 font-normal">
                              (
                              {unit === "percent"
                                ? `${bucket.count}`
                                : `${bucket.percentage.toFixed(1)}%`}
                              )
                            </span>
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--tf-bg-elevated)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#262627] dark:bg-white transition-all duration-300"
                            style={{
                              width: `${Math.min(100, bucket.percentage)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Open-ended recent values */}
                {item.recent_values.length > 0 && (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {item.recent_values.map((val, idx) => (
                      <div
                        key={idx}
                        className="px-3.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs leading-relaxed"
                      >
                        {val}
                      </div>
                    ))}
                  </div>
                )}

                {item.distribution.length === 0 &&
                  item.recent_values.length === 0 && (
                    <p className="text-xs italic text-[var(--tf-text-secondary)]">
                      No answers submitted for this question yet.
                    </p>
                  )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
