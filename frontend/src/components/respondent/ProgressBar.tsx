import React from "react";

interface ProgressBarProps {
  percent: number;
  color: string;
  embedded?: boolean;
}

export function ProgressBar({
  percent,
  color,
  embedded = false,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className={`${
        embedded ? "absolute" : "fixed"
      } top-0 left-0 right-0 h-1 z-40 bg-black/10 dark:bg-white/10`}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full transition-all duration-300 ease-out"
        style={{
          width: `${clamped}%`,
          backgroundColor: color || "#262627",
        }}
      />
    </div>
  );
}
