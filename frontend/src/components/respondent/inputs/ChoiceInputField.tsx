"use client";

import React, { useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { ChoiceOption, Question, ThemeConfig } from "@/types/form";
import { AnswerValue } from "@/types/response";

interface ChoiceInputFieldProps {
  question: Question;
  value: AnswerValue | undefined;
  theme: ThemeConfig;
  onChange: (value: string | string[]) => void;
  onAutoAdvance: () => void;
}

export function ChoiceInputField({
  question,
  value,
  theme,
  onChange,
  onAutoAdvance,
}: ChoiceInputFieldProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownFilter, setDropdownFilter] = useState("");
  const [otherText, setOtherText] = useState("");

  const choices: ChoiceOption[] = useMemo(() => {
    const raw = question.settings.choices || [];
    if (!question.settings.randomize) return raw;
    // Deterministic shuffle per question ID so order stays stable during session
    return [...raw].sort((a, b) =>
      (a.id + question.id).localeCompare(b.id + question.id)
    );
  }, [question.settings.choices, question.settings.randomize, question.id]);

  const allowMultiple = Boolean(question.settings.allow_multiple);

  if (question.type === "dropdown") {
    const selectedStr = typeof value === "string" ? value : "";
    const filteredChoices = choices.filter((c) =>
      c.label.toLowerCase().includes(dropdownFilter.trim().toLowerCase())
    );

    return (
      <div className="w-full relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((v) => !v)}
          style={{
            color: theme.answer_color,
            borderColor: theme.answer_color,
          }}
          className="w-full flex items-center justify-between border-b-2 pb-2.5 text-xl sm:text-2xl text-left outline-none cursor-pointer"
        >
          <span className={selectedStr ? "" : "opacity-45"}>
            {selectedStr || "Type or select an option"}
          </span>
          <ChevronDown
            className={`w-5 h-5 transition-transform ${
              dropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {dropdownOpen && (
          <div
            className="mt-2 rounded-xl border shadow-xl max-h-64 overflow-y-auto backdrop-blur-md z-30"
            style={{
              backgroundColor: theme.background_color,
              borderColor: `${theme.answer_color}45`,
              color: theme.answer_color,
            }}
          >
            <div
              className="sticky top-0 p-2 border-b flex items-center gap-2"
              style={{
                backgroundColor: theme.background_color,
                borderColor: `${theme.answer_color}25`,
              }}
            >
              <Search className="w-4 h-4 opacity-60" />
              <input
                type="text"
                value={dropdownFilter}
                autoFocus
                onChange={(e) => setDropdownFilter(e.target.value)}
                placeholder="Search options..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            <div className="p-1.5 space-y-1">
              {filteredChoices.length === 0 ? (
                <p className="text-xs opacity-65 px-3 py-2">No matching options</p>
              ) : (
                filteredChoices.map((opt) => {
                  const isSelected = selectedStr === opt.label;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChange(opt.label);
                        setDropdownOpen(false);
                        setTimeout(() => onAutoAdvance(), 180);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition text-left cursor-pointer"
                      style={{
                        backgroundColor: isSelected
                          ? `${theme.answer_color}24`
                          : "transparent",
                      }}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Multiple Choice
  const selectedArray = Array.isArray(value)
    ? value
    : typeof value === "string" && value
    ? [value]
    : [];

  const handleToggle = (label: string) => {
    if (allowMultiple) {
      const exists = selectedArray.includes(label);
      const next = exists
        ? selectedArray.filter((x) => x !== label)
        : [...selectedArray, label];
      onChange(next);
    } else {
      onChange(label);
      setTimeout(() => onAutoAdvance(), 220);
    }
  };

  return (
    <div className="w-full space-y-2.5">
      {allowMultiple && (
        <p className="text-xs opacity-70 pb-1">Choose as many as you like</p>
      )}
      <div className="grid grid-cols-1 gap-2 max-w-md">
        {choices.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isSelected = selectedArray.includes(opt.label);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleToggle(opt.label)}
              style={{
                borderColor: isSelected
                  ? theme.answer_color
                  : `${theme.answer_color}45`,
                backgroundColor: isSelected
                  ? `${theme.answer_color}24`
                  : `${theme.answer_color}0E`,
                color: theme.answer_color,
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition cursor-pointer ${
                isSelected ? "ring-1 ring-current shadow-xs" : "hover:opacity-95"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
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
                  {letter}
                </span>
                <span className="text-base sm:text-lg font-medium truncate">
                  {opt.label}
                </span>
              </div>
              {isSelected && <Check className="w-4 h-4 shrink-0" />}
            </button>
          );
        })}

        {question.settings.allow_other && (
          <div
            className="flex items-center gap-3 px-3.5 py-2 rounded-lg border"
            style={{
              borderColor: `${theme.answer_color}45`,
              backgroundColor: `${theme.answer_color}0E`,
              color: theme.answer_color,
            }}
          >
            <span
              className="w-6 h-6 rounded text-xs font-bold flex items-center justify-center border shrink-0"
              style={{ borderColor: theme.answer_color }}
            >
              {String.fromCharCode(65 + choices.length)}
            </span>
            <input
              type="text"
              value={otherText}
              onChange={(e) => {
                setOtherText(e.target.value);
                if (allowMultiple) {
                  const base = selectedArray.filter(
                    (s) => s !== otherText && s.trim() !== ""
                  );
                  onChange(e.target.value ? [...base, e.target.value] : base);
                } else {
                  onChange(e.target.value);
                }
              }}
              placeholder="Other (type your answer)..."
              className="flex-1 bg-transparent text-base outline-none placeholder:opacity-50"
            />
          </div>
        )}
      </div>
    </div>
  );
}
