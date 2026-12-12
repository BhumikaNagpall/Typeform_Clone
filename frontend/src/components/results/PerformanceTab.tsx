import React from "react";
import { Calendar, ChevronDown, Monitor } from "lucide-react";
import { FormAnalytics } from "@/types/response";

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0s";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function PerformanceTab({ analytics }: { analytics: FormAnalytics }) {
  const { performance, funnel } = analytics;
  const hasActivity = performance.views > 0 || performance.submissions > 0;

  const kpis = [
    { label: "Views", value: performance.views.toLocaleString() },
    { label: "Starts", value: performance.starts.toLocaleString() },
    { label: "Submissions", value: performance.submissions.toLocaleString() },
    {
      label: "Completion rate",
      value: hasActivity ? `${performance.completion_rate.toFixed(1)}%` : "—",
    },
    {
      label: "Time to complete",
      value: hasActivity ? formatDuration(performance.avg_duration_seconds) : "—",
    },
  ];

  return (
    <div className="space-y-6">
      {/* All time / All devices Filter Pills (matching Image 9) */}
      <div className="flex items-center gap-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] font-medium">
          <Calendar className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
          <span>All time</span>
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] font-medium">
          <Monitor className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
          <span>All devices</span>
          <ChevronDown className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
        </span>
      </div>

      {/* At a glance KPI Cards */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold">At a glance</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 space-y-2"
            >
              <p className="text-xs font-medium text-[var(--tf-text-secondary)]">
                {kpi.label}
              </p>
              <p className="text-2xl font-medium tracking-tight text-[var(--tf-text-primary)]">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Question-by-Question Drop-off Funnel (or Typeform visual empty drop-off card when 0 views) */}
      {!hasActivity ? (
        <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-6 sm:p-10 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-2 max-w-sm">
            <h3 className="text-xl font-medium">See where users drop off</h3>
            <p className="text-sm text-[var(--tf-text-secondary)] leading-relaxed">
              Share your form or preview submissions to identify which questions
              have drop-offs and optimize your completion rate.
            </p>
          </div>
          <div className="rounded-2xl bg-[#EEF2F5] dark:bg-[var(--tf-bg-page)] p-6 flex flex-col items-center gap-2.5 text-xs">
            <div className="w-full max-w-xs rounded-xl bg-[var(--tf-bg-surface)] border border-[var(--tf-border)] px-4 py-3 shadow-2xs">
              <p className="font-medium truncate">
                {funnel[0]?.title || "Question 1"}
              </p>
              <p className="text-[11px] text-[var(--tf-text-secondary)]">
                0 views recorded
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200/70 text-[11px] font-medium">
              ↓ Drop-off tracking ready
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--tf-border)] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">
                Question-by-question drop-off funnel
              </h3>
              <p className="text-xs text-[var(--tf-text-secondary)] mt-0.5">
                Tracks partial-response sessions to reveal where respondents stop.
              </p>
            </div>
            {performance.test_submissions > 0 && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]">
                {performance.test_submissions} test submission(s)
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--tf-bg-page)] text-xs text-[var(--tf-text-secondary)] border-b border-[var(--tf-border)]">
                <tr>
                  <th className="px-5 py-3 font-medium">Question</th>
                  <th className="px-4 py-3 font-medium text-right">Reached</th>
                  <th className="px-4 py-3 font-medium text-right">Answered</th>
                  <th className="px-4 py-3 font-medium text-right">
                    Drop-offs
                  </th>
                  <th className="px-5 py-3 font-medium w-56">Drop-off rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--tf-border)]">
                {funnel.map((row) => (
                  <tr
                    key={row.question_id}
                    className="hover:bg-[var(--tf-bg-page)]/60"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="px-2 py-0.5 rounded bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] text-[11px] font-semibold shrink-0">
                          Q{row.order + 1}
                        </span>
                        <span className="font-medium truncate max-w-md">
                          {row.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {row.reached_count}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      {row.answered_count}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-[var(--tf-text-secondary)]">
                      {row.dropoff_count}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 rounded-full bg-[var(--tf-bg-elevated)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#262627] dark:bg-white transition-all"
                            style={{
                              width: `${Math.min(100, row.dropoff_rate)}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs font-medium tabular-nums w-12 text-right">
                          {row.dropoff_rate.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
