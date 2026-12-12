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
