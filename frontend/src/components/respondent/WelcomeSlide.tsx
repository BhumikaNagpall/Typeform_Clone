import React from "react";
import { Clock } from "lucide-react";
import { ThemeConfig, WelcomeScreenConfig } from "@/types/form";

interface WelcomeSlideProps {
  welcome: WelcomeScreenConfig;
  questionCount: number;
  theme: ThemeConfig;
  onStart: () => void;
}

export function WelcomeSlide({
  welcome,
  questionCount,
  theme,
  onStart,
}: WelcomeSlideProps) {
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
      className={`tf-animate-forward w-full max-w-[680px] mx-auto px-6 flex flex-col gap-5 ${alignClass}`}
    >
      {welcome.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={welcome.image_url}
          alt={welcome.title}
          className="w-full max-h-60 object-cover rounded-xl shadow-md mb-1"
        />
      )}

      <h1
        className={`font-semibold tracking-tight leading-tight ${titleSizeClass}`}
        style={{ color: theme.question_color }}
      >
        {welcome.title || "Welcome"}
      </h1>

      {welcome.description && (
        <p
          className="text-base sm:text-xl opacity-80 leading-relaxed max-w-xl"
          style={{ color: theme.question_color }}
        >
          {welcome.description}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3.5 pt-2">
        <button
          type="button"
          onClick={onStart}
          className="px-6 py-2.5 text-base font-semibold shadow-xs hover:opacity-90 active:scale-[0.99] transition cursor-pointer"
          style={{
            backgroundColor: theme.button_color,
            color: theme.button_text_color,
            borderRadius: theme.button_radius,
          }}
        >
          {welcome.button_text || "Start"}
        </button>
        <span className="text-xs opacity-70">
          press <strong>Enter ↵</strong>
        </span>
      </div>

      {welcome.show_time_to_complete && (
        <div className="inline-flex items-center gap-1.5 text-xs opacity-70">
          <Clock className="w-3.5 h-3.5" />
          <span>
            Takes {Math.max(1, Math.ceil(questionCount * 0.4))}{" "}
            {Math.ceil(questionCount * 0.4) === 1 ? "minute" : "minutes"}
          </span>
        </div>
      )}
    </div>
  );
}
