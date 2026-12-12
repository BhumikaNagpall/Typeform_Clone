"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { Monitor, RotateCcw, Smartphone, X } from "lucide-react";
import { FormDetail } from "@/types/form";
import { api } from "@/lib/api";
import { RespondentPlayer } from "@/components/respondent/RespondentPlayer";

function PreviewFormInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [form, setForm] = useState<FormDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const data = await api.getForm(id);
        if (!cancelled) setForm(data);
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
      document.title = `Typeform - Preview | ${form.title}`;
    }
  }, [form?.title]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
        Loading preview...
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-base font-semibold">Form not found</p>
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
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#191919]">
      {/* Floating Typeform Preview Pill Bar (matching Image 3 & 4) */}
      <div className="pt-4 pb-2 flex items-center justify-center z-50">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-sm">
          <Link
            href={`/forms/${form.id}/edit`}
            title="Close preview"
            aria-label="Close preview"
            className="p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] transition"
          >
            <X className="w-4 h-4" />
          </Link>

          <div className="h-4 w-px bg-[var(--tf-border)] mx-0.5" />

          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`p-1.5 rounded-lg cursor-pointer transition ${
              viewport === "desktop"
                ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`}
            title="Desktop preview"
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`p-1.5 rounded-lg cursor-pointer transition ${
              viewport === "mobile"
                ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`}
            title="Mobile preview"
          >
            <Smartphone className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-[var(--tf-border)] mx-0.5" />

          <button
            type="button"
            onClick={() => setResetKey((k) => k + 1)}
            title="Restart preview"
            className="p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Centered Card Stage */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div
          className={
            viewport === "mobile"
              ? "w-[380px] h-[700px] rounded-2xl border border-[var(--tf-border)] shadow-xl overflow-hidden bg-white"
              : "w-full max-w-5xl min-h-[78vh] rounded-2xl border border-[var(--tf-border)] shadow-md overflow-hidden bg-white"
          }
        >
          <RespondentPlayer
            key={resetKey}
            form={form}
            isPreview={true}
            embedded={true}
            constrainedFrame={viewport === "mobile" ? "mobile" : undefined}
          />
        </div>
      </div>
    </div>
  );
}

export default function PreviewFormPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
          Loading preview...
        </div>
      }
    >
      <PreviewFormInner params={params} />
    </Suspense>
  );
}
