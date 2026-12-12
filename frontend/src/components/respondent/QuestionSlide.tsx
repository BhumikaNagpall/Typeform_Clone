"use client";

import React from "react";
import { AlertCircle, ArrowRight, CreditCard } from "lucide-react";
import { Question, ThemeConfig } from "@/types/form";
import { AnswerValue } from "@/types/response";
import { TextInputField } from "./inputs/TextInputField";
import { ChoiceInputField } from "./inputs/ChoiceInputField";
import { YesNoInputField } from "./inputs/YesNoInputField";
import { RatingInputField } from "./inputs/RatingInputField";
import { FileUploadField } from "./inputs/FileUploadField";

interface QuestionSlideProps {
  slug: string;
  isPreview: boolean;
  question: Question;
  displayNumber: number;
  isLastStep: boolean;
  showNumbers: boolean;
  theme: ThemeConfig;
  value: AnswerValue | undefined;
  error: string | null;
  direction: "forward" | "backward";
  submitting: boolean;
  onChange: (value: AnswerValue) => void;
  onAdvance: () => void;
}

export function QuestionSlide({
  slug,
  isPreview,
  question,
  displayNumber,
  isLastStep,
  showNumbers,
  theme,
  value,
  error,
  direction,
  submitting,
  onChange,
  onAdvance,
}: QuestionSlideProps) {
  const alignClass =
    theme.alignment === "center"
      ? "text-center items-center"
      : "text-left items-start";
  const titleSizeClass =
    theme.size === "lg"
      ? "text-2xl sm:text-3xl"
      : theme.size === "sm"
      ? "text-lg sm:text-xl"
      : "text-xl sm:text-2xl";

  return (
    <div
      key={question.id}
      className={`${
        direction === "backward"
          ? "tf-animate-backward"
          : "tf-animate-forward"
      } w-full max-w-[680px] mx-auto px-6 flex flex-col gap-5 ${alignClass}`}
    >
      {/* Question Heading */}
      <div className="w-full flex items-start gap-2.5">
        {showNumbers && (
          <span
            className="inline-flex items-center gap-1 text-sm sm:text-base font-semibold mt-1 shrink-0"
            style={{ color: theme.answer_color }}
          >
            <span>{displayNumber}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        )}
        <div className="flex-1 min-w-0 space-y-2">
          <h2
            className={`font-medium leading-snug ${titleSizeClass}`}
            style={{ color: theme.question_color }}
          >
            {question.title}
            {question.required && (
              <span
                className="ml-1 font-bold"
                style={{ color: theme.answer_color }}
                aria-label="required"
              >
                *
              </span>
            )}
          </h2>
          {question.description && (
            <p
              className="text-sm sm:text-base opacity-75 leading-relaxed"
              style={{ color: theme.question_color }}
            >
              {question.description}
            </p>
          )}
        </div>
      </div>

      {/* Question Input Control */}
      <div className="w-full pt-1">
        {(question.type === "short_text" ||
          question.type === "long_text" ||
          question.type === "email" ||
          question.type === "number") && (
          <TextInputField
            question={question}
            value={
              typeof value === "string" || typeof value === "number"
                ? value
                : ""
            }
            theme={theme}
            onChange={(val) => onChange(val)}
            onAdvance={onAdvance}
          />
        )}

        {(question.type === "multiple_choice" ||
          question.type === "dropdown") && (
          <ChoiceInputField
            question={question}
            value={value}
            theme={theme}
            onChange={(val) => onChange(val)}
            onAutoAdvance={onAdvance}
          />
        )}

        {question.type === "yes_no" && (
          <YesNoInputField
            question={question}
            value={value}
            theme={theme}
            onChange={(val) => onChange(val)}
            onAutoAdvance={onAdvance}
          />
        )}

        {question.type === "rating" && (
          <RatingInputField
            question={question}
            value={value}
            theme={theme}
            onChange={(val) => onChange(val)}
            onAutoAdvance={onAdvance}
          />
        )}

        {question.type === "file_upload" && (
          <FileUploadField
            slug={slug}
            isPreview={isPreview}
            question={question}
            value={value}
            theme={theme}
            onChange={(val) => onChange(val)}
          />
        )}

        {question.type === "payment" && (
          <div
            className="rounded-xl border p-5 flex items-center gap-3"
            style={{
              borderColor: `${theme.answer_color}45`,
              backgroundColor: `${theme.answer_color}12`,
              color: theme.answer_color,
            }}
          >
            <CreditCard className="w-5 h-5 shrink-0" />
            <div className="text-sm">
              <p className="font-semibold">Payment Block (Coming Soon)</p>
              <p className="text-xs opacity-75">
                Stripe checkout integration is mocked in demo mode. Press OK to
                continue.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Inline Validation Error */}
      {error && (
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-500 border border-rose-500/30">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Button + Enter Hint */}
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          disabled={submitting}
          onClick={onAdvance}
          className="px-5 py-2.5 text-sm sm:text-base font-semibold shadow-sm hover:opacity-90 active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
          style={{
            backgroundColor: theme.button_color,
            color: theme.button_text_color,
            borderRadius: theme.button_radius,
          }}
        >
          {submitting
            ? "Submitting..."
            : isLastStep
            ? "Submit"
            : "OK ✓"}
        </button>
        {question.type !== "long_text" && (
          <span className="text-xs opacity-70">
            press <strong>Enter ↵</strong>
          </span>
        )}
      </div>
    </div>
  );
}
