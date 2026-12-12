"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormDetail, ThemePreset } from "@/types/form";
import { api } from "@/lib/api";
import {
  BuilderMainTab,
  TopBuilderHeader,
} from "@/components/layout/TopBuilderHeader";
import { BuilderContentView } from "@/components/builder/BuilderContentView";
import { WorkflowView } from "@/components/builder/WorkflowView";
import { ConnectView } from "@/components/builder/ConnectView";
import { ShareView } from "@/components/builder/ShareView";

function FormEditInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") as
    | Exclude<BuilderMainTab, "results">
    | null;

  const [activeTab, setActiveTab] = useState<Exclude<BuilderMainTab, "results">>(
    initialTab && ["content", "workflow", "connect", "share"].includes(initialTab)
      ? initialTab
      : "content"
  );
  const [form, setForm] = useState<FormDetail | null>(null);
  const [presets, setPresets] = useState<ThemePreset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [formData, themeData] = await Promise.all([
          api.getForm(id),
          api.listThemes(),
        ]);
        if (!cancelled) {
          setForm(formData);
          setPresets(themeData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load form"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (form?.title) {
      const tabLabel =
        activeTab === "content"
          ? "Create"
          : activeTab === "workflow"
          ? "Logic"
          : activeTab === "connect"
          ? "Connect"
          : "Share";
      document.title = `Typeform - ${tabLabel} | ${form.title}`;
    }
  }, [form?.title, activeTab]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
        Loading form builder...
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--tf-bg-page)] p-6 text-center">
        <p className="text-base font-semibold">Unable to open form</p>
        <p className="text-sm text-[var(--tf-text-secondary)]">
          {error || "Form not found."}
        </p>
        <Link
          href="/workspace"
          className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen flex overflow-hidden bg-[var(--tf-bg-page)]">
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
      <TopBuilderHeader
        form={form}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onFormUpdated={setForm}
      />

      {activeTab === "content" && (
        <BuilderContentView
          form={form}
          presets={presets}
          onFormUpdated={setForm}
          onOpenWorkflow={() => setActiveTab("workflow")}
        />
      )}
      {activeTab === "workflow" && (
        <WorkflowView form={form} onFormUpdated={setForm} />
      )}
      {activeTab === "connect" && <ConnectView />}
      {activeTab === "share" && (
        <ShareView form={form} onFormUpdated={setForm} />
      )}
      </div>
    </div>
  );
}

export default function FormEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
          Loading form builder...
        </div>
      }
    >
      <FormEditInner params={params} />
    </Suspense>
  );
}
