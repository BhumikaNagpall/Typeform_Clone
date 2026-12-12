"use client";

import React, { useRef, useState } from "react";
import { FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import { Question, ThemeConfig } from "@/types/form";
import { AnswerValue, UploadedFileRef } from "@/types/response";
import { api, ApiError } from "@/lib/api";

interface FileUploadFieldProps {
  slug: string;
  isPreview: boolean;
  question: Question;
  value: AnswerValue | undefined;
  theme: ThemeConfig;
  onChange: (val: UploadedFileRef | null) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileUploadField({
  slug,
  isPreview,
  question,
  value,
  theme,
  onChange,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileVal =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as UploadedFileRef)
      : null;

  const maxSizeMb = question.settings.max_size_mb || 10;
  const allowedExts = question.settings.allowed_extensions || [];

  const handleFile = async (file: File) => {
    setUploadError(null);
    if (file.size > maxSizeMb * 1024 * 1024) {
      setUploadError(`File exceeds maximum size of ${maxSizeMb} MB.`);
      return;
    }

    if (allowedExts.length > 0) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      if (!allowedExts.map((e) => e.toLowerCase()).includes(ext)) {
        setUploadError(
          `Allowed file types: ${allowedExts.map((e) => `.${e}`).join(", ")}`
        );
        return;
      }
    }

    setUploading(true);
    try {
      const ref = isPreview
        ? await api.uploadPreviewFile(slug, question.id, file)
        : await api.uploadFile(slug, question.id, file);
      onChange(ref);
    } catch (err) {
      if (err instanceof ApiError) {
        setUploadError(err.message);
      } else {
        setUploadError("Upload failed. Please try again.");
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="w-full space-y-2.5">
      {fileVal ? (
        <div
          className="flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border"
          style={{
            borderColor: theme.answer_color,
            backgroundColor: `${theme.answer_color}14`,
            color: theme.answer_color,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {fileVal.filename}
              </p>
              <p className="text-xs opacity-75">
                {formatBytes(fileVal.size_bytes)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange(null);
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer shrink-0"
            aria-label="Remove uploaded file"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          onClick={() => inputRef.current?.click()}
          style={{
            borderColor: dragging
              ? theme.answer_color
              : `${theme.answer_color}55`,
            backgroundColor: dragging
              ? `${theme.answer_color}1A`
              : `${theme.answer_color}08`,
            color: theme.answer_color,
          }}
          className="w-full rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition hover:opacity-90 space-y-2"
        >
          {uploading ? (
            <>
              <Loader2 className="w-7 h-7 mx-auto animate-spin" />
              <p className="text-sm font-medium">Uploading file...</p>
            </>
          ) : (
            <>
              <UploadCloud className="w-7 h-7 mx-auto opacity-85" />
              <p className="text-sm font-semibold">
                Choose file or drag it here
              </p>
              <p className="text-xs opacity-70">
                Max {maxSizeMb} MB
                {allowedExts.length > 0
                  ? ` • ${allowedExts.map((e) => `.${e}`).join(", ")}`
                  : ""}
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={
          allowedExts.length > 0
            ? allowedExts.map((e) => `.${e}`).join(",")
            : undefined
        }
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      {uploadError && (
        <p className="text-xs font-medium text-rose-500 bg-rose-500/10 px-3 py-1.5 rounded-lg inline-block">
          {uploadError}
        </p>
      )}
    </div>
  );
}
