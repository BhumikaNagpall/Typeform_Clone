"use client";

import React, { useState } from "react";
import { Heart, Star, ThumbsUp } from "lucide-react";
import { Question, ThemeConfig } from "@/types/form";
import { AnswerValue } from "@/types/response";

interface RatingInputFieldProps {
  question: Question;
  value: AnswerValue | undefined;
  theme: ThemeConfig;
  onChange: (val: number) => void;
  onAutoAdvance: () => void;
}

export function RatingInputField({
  question,
  value,
  theme,
  onChange,
  onAutoAdvance,
}: RatingInputFieldProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxRating = question.settings.max_rating || 5;
  const shape = question.settings.shape || "star";
  const currentNum = typeof value === "number" ? value : Number(value) || 0;
  const displayFill = hovered ?? currentNum;

  const renderShape = (filled: boolean) => {
    const cls = `w-7 h-7 transition-transform ${
      filled ? "scale-105 fill-current" : "opacity-60"
    }`;
    if (shape === "heart") return <Heart className={cls} />;
    if (shape === "thumb") return <ThumbsUp className={cls} />;
    return <Star className={cls} />;
  };

  return (
    <div className="flex flex-wrap gap-2.5 w-full">
      {Array.from({ length: maxRating }, (_, i) => i + 1).map((num) => {
        const isFilled = num <= displayFill;
        const isExact = num === currentNum;
        return (
          <button
            key={num}
            type="button"
            onMouseEnter={() => setHovered(num)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => {
              onChange(num);
              setTimeout(() => onAutoAdvance(), 220);
            }}
            style={{
              borderColor: isExact
                ? theme.answer_color
                : `${theme.answer_color}45`,
              backgroundColor: isExact
                ? `${theme.answer_color}22`
                : `${theme.answer_color}0A`,
              color: theme.answer_color,
            }}
            className="flex flex-col items-center gap-1.5 px-3.5 py-3 rounded-xl border transition cursor-pointer hover:scale-[1.03]"
            aria-label={`Rate ${num} out of ${maxRating}`}
          >
            {renderShape(isFilled)}
            <span className="text-xs font-semibold">{num}</span>
          </button>
        );
      })}
    </div>
  );
}
