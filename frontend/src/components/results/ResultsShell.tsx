"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Gem, RefreshCw, Sparkles } from "lucide-react";
import { FormDetail } from "@/types/form";
import {
  FormAnalytics,
  ResponseDetail,
  ResponseListItem,
} from "@/types/response";
import { api } from "@/lib/api";
import { useToast } from "@/components/layout/ToastProvider";
import { TopBuilderHeader } from "@/components/layout/TopBuilderHeader";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";
import { PerformanceTab } from "./PerformanceTab";
import { SummaryTab } from "./SummaryTab";
import { ResponsesTab } from "./ResponsesTab";
import { ResponseDetailDrawer } from "./ResponseDetailDrawer";

type ResultsSubTab = "performance" | "summary" | "responses";

export function ResultsShell({ formId }: { formId: string }) {
  const { showToast } = useToast();
  const [form, setForm] = useState<FormDetail | null>(null);
  const [analytics, setAnalytics] = useState<FormAnalytics | null>(null);
  const [responses, setResponses] = useState<ResponseListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedResponse, setSelectedResponse] =
    useState<ResponseDetail | null>(null);

  const [subTab, setSubTab] = useState<ResultsSubTab>("performance");
  const [includeTest, setIncludeTest] = useState(true);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [smartInsightsOpen, setSmartInsightsOpen] = useState(false);

  useEffect(() => {
    if (form?.title) {
      document.title = `Typeform - Results | ${form.title}`;
    }
  }, [form?.title]);

  const loadAll = useCallback(async () => {
    try {
      const [formData, analyticsData, responsesData] = await Promise.all([
        api.getForm(formId),
        api.getAnalytics(formId, includeTest),
        api.listResponses(formId, {
          search: search.trim() || undefined,
          include_test: includeTest,
          limit: 100,
        }),
      ]);
      setForm(formData);
      setAnalytics(analyticsData);
      setResponses(responsesData.results);
      setTotalCount(responsesData.count);
    } catch {
      showToast("Failed to load form results", "error");
    } finally {
      setLoading(false);
    }
  }, [formId, includeTest, search, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAll();
    }, 150);
    return () => clearTimeout(t);
  }, [loadAll]);

  const handleGenerateTest = async () => {
    setGenerating(true);
    try {
      await api.generateTestResponse(formId);
      showToast("Generated realistic test response");
      await loadAll();
    } catch {
      showToast("Failed to generate test response", "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectResponse = async (responseId: string) => {
    try {
      const detail = await api.getResponse(formId, responseId);
      setSelectedResponse(detail);
    } catch {
      showToast("Could not load submission detail", "error");
    }
  };

  const handleDeleteResponse = async (responseId: string) => {
    try {
      await api.deleteResponse(formId, responseId);
      if (selectedResponse?.id === responseId) setSelectedResponse(null);
      showToast("Response deleted");
      await loadAll();
    } catch {
      showToast("Failed to delete response", "error");
    }
  };

  if (loading && !form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
        Loading results...
      </div>
    );
  }

  if (!form || !analytics) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-base font-semibold">Results unavailable</p>
        <Link
          href="/workspace"
          className="px-4 py-2 rounded-lg text-sm bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)]">
      <TopBuilderHeader
        form={form}
        activeTab="results"
        onFormUpdated={setForm}
      />

      {/* Secondary 48px Sub-tab Strip (left-aligned like Typeform Image 9) */}
      <div className="min-h-12 py-1.5 border-b border-[var(--tf-border)] bg-[var(--tf-bg-page)] px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center h-9 gap-6">
          <button
            type="button"
            onClick={() => setSmartInsightsOpen(true)}
            className="h-full inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap border-b-2 border-transparent text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
          >
            <span>Smart Insights</span>
            <Gem className="w-3.5 h-3.5 text-[var(--tf-emerald)]" />
          </button>
          {(
            [
              { key: "performance", label: "Form performance" },
              { key: "summary", label: "Response summary" },
              {
                key: "responses",
                label: `Responses (${totalCount})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSubTab(tab.key)}
              className={`h-full inline-flex items-center text-xs sm:text-sm whitespace-nowrap border-b-2 transition cursor-pointer ${
                subTab === tab.key
                  ? "border-[var(--tf-text-primary)] text-[var(--tf-text-primary)] font-medium"
                  : "border-transparent text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="hidden md:inline-flex items-center gap-1.5 text-xs text-[var(--tf-text-secondary)] cursor-pointer mr-1">
            <input
              type="checkbox"
              checked={includeTest}
              onChange={(e) => setIncludeTest(e.target.checked)}
              className="rounded"
            />
            <span>Include test</span>
          </label>

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateTest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tf-border)] text-xs font-medium hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
            <span className="hidden sm:inline">
              {generating ? "Generating..." : "Generate test response"}
            </span>
          </button>

          <a
            href={api.getExportCsvUrl(form.id, includeTest)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </a>

          <button
            type="button"
            onClick={() => loadAll()}
            title="Refresh results"
            className="p-1.5 rounded-lg border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Results Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-5 sm:p-8">
        {subTab === "performance" && <PerformanceTab analytics={analytics} />}
        {subTab === "summary" && <SummaryTab analytics={analytics} />}
        {subTab === "responses" && (
          <ResponsesTab
            form={form}
            responses={responses}
            totalCount={totalCount}
            search={search}
            onSearchChange={setSearch}
            onSelectResponse={handleSelectResponse}
            onDeleteResponse={handleDeleteResponse}
            onGenerateTest={handleGenerateTest}
            generating={generating}
          />
        )}
      </main>

      {(() => {
        const selectedIdx = selectedResponse
          ? responses.findIndex((r) => r.id === selectedResponse.id)
          : -1;
        return (
          <ResponseDetailDrawer
            response={selectedResponse}
            hasPrev={selectedIdx > 0}
            hasNext={selectedIdx >= 0 && selectedIdx < responses.length - 1}
            onPrev={() => {
              if (selectedIdx > 0) {
                handleSelectResponse(responses[selectedIdx - 1].id);
              }
            }}
            onNext={() => {
              if (selectedIdx >= 0 && selectedIdx < responses.length - 1) {
                handleSelectResponse(responses[selectedIdx + 1].id);
              }
            }}
            onClose={() => setSelectedResponse(null)}
            onDelete={handleDeleteResponse}
          />
        );
      })()}

      <ComingSoonModal
        open={smartInsightsOpen}
        badge="Pro Feature — Coming Soon"
        title="Smart Insights"
        description="AI-powered sentiment themes and automatic takeaway summaries are coming soon. Form performance, drop-off funnels, response summaries, and CSV exports are live right here!"
        onClose={() => setSmartInsightsOpen(false)}
      />
    </div>
  );
}
