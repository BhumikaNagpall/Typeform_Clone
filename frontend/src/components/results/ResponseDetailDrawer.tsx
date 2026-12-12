"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Download, FileText, Trash2, X } from "lucide-react";
import { ResponseDetail, UploadedFileRef } from "@/types/response";
import { resolveBackendUrl } from "@/lib/api";

interface ResponseDetailDrawerProps {
  response: ResponseDetail | null;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onClose: () => void;
  onDelete: (responseId: string) => void;
}

function isUploadedFileRef(val: unknown): val is UploadedFileRef {
  return (
    Boolean(val) &&
    typeof val === "object" &&
    !Array.isArray(val) &&
    "file_id" in (val as Record<string, unknown>) &&
    "download_url" in (val as Record<string, unknown>)
  );
}

export function ResponseDetailDrawer({
  response,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  onClose,
  onDelete,
}: ResponseDetailDrawerProps) {
  if (!response) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] border-l border-[var(--tf-border)] shadow-2xl flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[var(--tf-border)] flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold">Submission Details</h3>
              {response.is_test && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                  Test
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--tf-text-secondary)] mt-0.5">
              {new Date(response.submitted_at).toLocaleString()} •{" "}
              {response.device_type} • {response.duration_seconds}s
            </p>
          </div>
          <div className="flex items-center gap-1">
            {(onPrev || onNext) && (
              <>
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={onPrev}
                  title="Previous submission"
                  className="p-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={onNext}
                  title="Next submission"
                  className="p-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              aria-label="Close submission details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {response.answers.length === 0 ? (
            <p className="text-sm text-[var(--tf-text-secondary)]">
              No answers recorded in this submission.
            </p>
          ) : (
            response.answers.map((ans, idx) => {
              const fileRef = isUploadedFileRef(ans.value_json)
                ? ans.value_json
                : null;
              const isImage =
                fileRef && fileRef.content_type?.startsWith("image/");

              return (
                <div
                  key={ans.id}
                  className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--tf-text-secondary)]">
                    <span className="font-semibold">
                      {idx + 1}. {ans.question_title_snapshot}
                    </span>
                    <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-[var(--tf-bg-elevated)]">
                      {ans.question_type_snapshot}
                    </span>
                  </div>

                  {fileRef ? (
                    <div className="space-y-2.5 pt-1">
                      {isImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`${resolveBackendUrl(
                            fileRef.download_url
                          )}?inline=1`}
                          alt={fileRef.filename}
                          className="max-h-48 rounded-lg border border-[var(--tf-border)] object-contain"
                        />
                      )}
                      <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)]">
                        <span className="flex items-center gap-2 text-xs font-medium truncate">
                          <FileText className="w-4 h-4 text-[var(--tf-text-secondary)] shrink-0" />
                          <span className="truncate">{fileRef.filename}</span>
                        </span>
                        <a
                          href={resolveBackendUrl(fileRef.download_url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--tf-text-primary)] hover:underline shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm font-medium whitespace-pre-wrap break-words">
                      {ans.value_text || (
                        <span className="italic opacity-50">No answer</span>
                      )}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="px-6 py-4 border-t border-[var(--tf-border)] flex items-center justify-between">
          <span className="text-[11px] font-mono text-[var(--tf-text-secondary)]">
            ID: {response.id.slice(0, 8)}...
          </span>
          <button
            type="button"
            onClick={() => onDelete(response.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete response</span>
          </button>
        </div>
      </div>
    </div>
  );
}
