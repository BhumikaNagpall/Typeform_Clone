"use client";

import React, { useEffect, useRef } from "react";
import { Question, ThemeConfig } from "@/types/form";

interface TextInputFieldProps {
  question: Question;
  value: string | number | null | undefined;
  theme: ThemeConfig;
  onChange: (value: string) => void;
  onAdvance: () => void;
}

export function TextInputField({
  question,
  value,
  theme,
  onChange,
  onAdvance,
}: TextInputFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (question.type === "long_text") {
        textareaRef.current?.focus();
      } else {
        inputRef.current?.focus();
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [question.id, question.type]);

  const strVal = value === null || value === undefined ? "" : String(value);

  if (question.type === "long_text") {
    return (
      <div className="w-full space-y-2">
        <textarea
          ref={textareaRef}
          rows={3}
          value={strVal}
          maxLength={question.settings.max_length || undefined}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              onAdvance();
            }
          }}
          placeholder={
            question.settings.placeholder || "Type your answer here..."
          }
          style={{
            color: theme.answer_color,
            borderColor: `${theme.answer_color}88`,
          }}
          className="w-full bg-transparent border-b focus:border-b-2 pb-2 text-lg sm:text-2xl outline-none resize-y placeholder:opacity-40 transition-all"
        />
        <div className="flex items-center justify-between text-xs opacity-65">
          <span>Shift + Enter for new line • Ctrl/Cmd + Enter to continue</span>
          {question.settings.max_length && (
            <span>
              {strVal.length} / {question.settings.max_length}
            </span>
          )}
        </div>
      </div>
    );
  }

  const inputType =
    question.type === "email"
      ? "email"
      : question.type === "number"
      ? "number"
      : "text";

  return (
    <div className="w-full space-y-2">
      <input
        ref={inputRef}
        type={inputType}
        value={strVal}
        min={question.settings.min ?? undefined}
        max={question.settings.max ?? undefined}
        maxLength={question.settings.max_length || undefined}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          question.settings.placeholder ||
          (question.type === "email"
            ? "name@example.com"
            : question.type === "number"
            ? "Type a number..."
            : "Type your answer here...")
        }
        style={{
          color: theme.answer_color,
          borderColor: `${theme.answer_color}88`,
        }}
        className="w-full bg-transparent border-b focus:border-b-2 pb-2 text-xl sm:text-2xl outline-none placeholder:opacity-40 transition-all"
      />
      {question.type === "number" &&
      ((question.settings.min !== null &&
        question.settings.min !== undefined) ||
        (question.settings.max !== null &&
          question.settings.max !== undefined)) ? (
        <p className="text-xs opacity-65">
          {question.settings.min !== null &&
          question.settings.min !== undefined
            ? `Min: ${question.settings.min}`
            : ""}{" "}
          {question.settings.max !== null &&
          question.settings.max !== undefined
            ? `Max: ${question.settings.max}`
            : ""}
        </p>
      ) : null}
    </div>
  );
}
