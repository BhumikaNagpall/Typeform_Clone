"use client";

import React, { Suspense, use } from "react";
import { ResultsShell } from "@/components/results/ResultsShell";

function FormResultsInner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ResultsShell formId={id} />;
}

export default function FormResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
          Loading results...
        </div>
      }
    >
      <FormResultsInner params={params} />
    </Suspense>
  );
}
