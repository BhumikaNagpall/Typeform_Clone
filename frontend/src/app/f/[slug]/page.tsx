"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { PublicFormDetail } from "@/types/form";
import { api } from "@/lib/api";
import { TypeformLogo } from "@/components/layout/TypeformLogo";
import { RespondentPlayer } from "@/components/respondent/RespondentPlayer";

function PublicFormInner({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [form, setForm] = useState<PublicFormDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setNotFoundErr(false);
      try {
        const data = await api.getPublicForm(slug);
        if (!cancelled) setForm(data);
      } catch {
        if (!cancelled) setNotFoundErr(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (form?.title) {
      document.title = `${form.title} | Typeform`;
    }
  }, [form?.title]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)]">
        <TypeformLogo className="h-7" />
        <div className="w-36 h-1 rounded-full bg-black/10 dark:bg-white/20 overflow-hidden">
          <div className="w-1/2 h-full bg-current rounded-full animate-pulse" />
        </div>
      </div>
    );
  }

  if (notFoundErr || !form) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)] p-6 text-center">
        <TypeformLogo className="h-7 mb-1" />
        <h1 className="text-2xl font-semibold">This form isn&apos;t available</h1>
        <p className="text-sm text-[var(--tf-text-secondary)] max-w-md">
          The link may be incorrect or the creator has unpublished this form.
        </p>
        <Link
          href="/workspace"
          className="mt-2 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)]"
        >
          Go to Workspace
        </Link>
      </div>
    );
  }

  return <RespondentPlayer form={form} isPreview={false} />;
}

export default function PublicFormPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)]">
          <TypeformLogo className="h-7" />
        </div>
      }
    >
      <PublicFormInner params={params} />
    </Suspense>
  );
}
