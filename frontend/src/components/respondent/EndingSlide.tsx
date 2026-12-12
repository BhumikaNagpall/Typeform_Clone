import React from "react";
import { CheckCircle2, ExternalLink, RotateCcw } from "lucide-react";
import { EndingScreen, ThemeConfig } from "@/types/form";

interface EndingSlideProps {
  ending: EndingScreen;
  theme: ThemeConfig;
  onRestart: () => void;
}

export function EndingSlide({ ending, theme, onRestart }: EndingSlideProps) {
  const alignClass =
    theme.alignment === "center"
      ? "text-center items-center"
      : "text-left items-start";
  const titleSizeClass =
    theme.size === "lg"
      ? "text-3xl sm:text-5xl"
      : theme.size === "sm"
      ? "text-2xl sm:text-3xl"
      : "text-2xl sm:text-4xl";

  return (
    <div
      className={`tf-animate-forward w-full max-w-[680px] mx-auto px-6 flex flex-col gap-5 relative ${alignClass}`}
    >
      <div
        className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm"
        style={{
          backgroundColor: `${theme.button_color}22`,
          color: theme.button_color,
        }}
      >
        <CheckCircle2 className="w-7 h-7" />
      </div>

      {ending.show_confetti && (
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest opacity-80">
          <span>✨ Response Recorded ✨</span>
        </div>
      )}

      <h1
        className={`font-semibold tracking-tight leading-tight ${titleSizeClass}`}
        style={{ color: theme.question_color }}
      >
        {ending.title || "Thank you!"}
      </h1>

      {ending.description && (
        <p
          className="text-base sm:text-xl opacity-80 leading-relaxed max-w-xl"
          style={{ color: theme.question_color }}
        >
          {ending.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        {ending.button_url ? (
          <a
            href={ending.button_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 text-base font-semibold shadow-md hover:opacity-90 transition"
            style={{
              backgroundColor: theme.button_color,
              color: theme.button_text_color,
              borderRadius: theme.button_radius,
            }}
          >
            <span>{ending.button_text || "Continue"}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        ) : (
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold shadow-md hover:opacity-90 transition cursor-pointer"
            style={{
              backgroundColor: theme.button_color,
              color: theme.button_text_color,
              borderRadius: theme.button_radius,
            }}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{ending.button_text || "Submit another response"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
