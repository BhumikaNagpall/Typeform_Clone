"use client";

import React from "react";
import { Check } from "lucide-react";
import { Question, ThemeConfig } from "@/types/form";
import { AnswerValue } from "@/types/response";

interface YesNoInputFieldProps {
  question: Question;
  value: AnswerValue | undefined;
  theme: ThemeConfig;
  onChange: (val: boolean) => void;
  onAutoAdvance: () => void;
}

export function YesNoInputField({
  question,
  value,
  theme,
  onChange,
  onAutoAdvance,
}: YesNoInputFieldProps) {
  const yesLabel = question.settings.yes_label || "Yes";
  const noLabel = question.settings.no_label || "No";

  const options = [
    { key: "Y", label: yesLabel, boolVal: true },
    { key: "N", label: noLabel, boolVal: false },
  ];

  return (
    <div className="flex flex-wrap gap-3 w-full">
      {options.map((opt) => {
        const isSelected = value === opt.boolVal;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => {
              onChange(opt.boolVal);
              setTimeout(() => onAutoAdvance(), 220);
            }}
            style={{
              borderColor: isSelected
                ? theme.answer_color
                : `${theme.answer_color}45`,
              backgroundColor: isSelected
                ? `${theme.answer_color}24`
                : `${theme.answer_color}0E`,
              color: theme.answer_color,
            }}
            className={`min-w-[160px] flex items-center justify-between gap-4 px-4 py-3 rounded-lg border text-left transition cursor-pointer ${
              isSelected ? "ring-1 ring-current shadow-xs" : "hover:opacity-95"
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-6 h-6 rounded text-xs font-bold flex items-center justify-center border shrink-0 transition"
                style={{
                  borderColor: theme.answer_color,
                  backgroundColor: isSelected
                    ? theme.answer_color
                    : "transparent",
                  color: isSelected
                    ? theme.background_color
                    : theme.answer_color,
                }}
              >
                {opt.key}
              </span>
              <span className="text-base sm:text-lg font-medium">
                {opt.label}
              </span>
            </div>
            {isSelected && <Check className="w-4 h-4 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}
