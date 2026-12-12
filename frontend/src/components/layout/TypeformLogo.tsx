import React from "react";

export function TypeformLogo({ className = "h-5" }: { className?: string }) {
  return (
    <span className="inline-flex items-center">
      <svg
        viewBox="0 0 32 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${className} w-auto`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="2"
          width="5.5"
          height="18"
          rx="2.75"
          fill="currentColor"
        />
        <rect
          x="9"
          y="2"
          width="22"
          height="18"
          rx="7"
          fill="currentColor"
        />
      </svg>
    </span>
  );
}

/** Small rounded-card Forms icon shown next to "Forms >" in Typeform builder header */
export function TypeformFormsIcon({ className = "h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} w-auto`}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="18"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect x="3.5" y="4" width="4" height="1.5" rx="0.75" fill="currentColor" />
      <rect x="3.5" y="7" width="3" height="1.5" rx="0.75" fill="currentColor" />
      <rect x="9.5" y="3.5" width="7" height="9" rx="1.5" fill="currentColor" />
    </svg>
  );
}

/** Combined Typeform vertical pill + blue rounded squircle initial badge used in Workspace header */
export function TypeformWorkspaceMark({ initial = "B" }: { initial?: string }) {
  return (
    <span className="inline-flex items-center gap-[3px]">
      <span
        className="w-[5.5px] h-[20px] rounded-full bg-[var(--tf-text-primary)] shrink-0"
        aria-hidden="true"
      />
      <span className="relative w-6 h-6 rounded-[7px] bg-[#3C6899] text-white text-xs font-medium flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
        <span
          className="absolute -left-2 top-0.5 w-4 h-5 rounded-full bg-white/15 pointer-events-none"
          aria-hidden="true"
        />
        <span
          className="absolute -right-2 top-0.5 w-4 h-5 rounded-full bg-white/15 pointer-events-none"
          aria-hidden="true"
        />
        <span className="relative z-10">{initial}</span>
      </span>
    </span>
  );
}

/** Ending / Exit screen icon (vertical bars + angled card matching Typeform Endings) */
export function TypeformEndingIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 18 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2.5 3.5V12.5M5.25 3.5V12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M8 4.4L14.5 2.5C15.1 2.33 15.7 2.78 15.7 3.4V12.6C15.7 13.22 15.1 13.67 14.5 13.5L8 11.6V4.4Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  );
}
