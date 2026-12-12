import React, { Suspense } from "react";
import { CreateFormStudio } from "@/components/workspace/CreateFormStudio";

export default function NewFormStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--tf-bg-page)] text-sm text-[var(--tf-text-secondary)]">
          Loading creation studio...
        </div>
      }
    >
      <CreateFormStudio />
    </Suspense>
  );
}
