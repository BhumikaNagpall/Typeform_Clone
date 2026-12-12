import React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface BottomNavControlsProps {
  canGoBack: boolean;
  canGoForward: boolean;
  showPoweredBy: boolean;
  buttonColor: string;
  buttonTextColor: string;
  buttonRadius: string;
  embedded?: boolean;
  onBack: () => void;
  onForward: () => void;
}

export function BottomNavControls({
  canGoBack,
  canGoForward,
  showPoweredBy,
  buttonColor,
  buttonTextColor,
  buttonRadius,
  embedded = false,
  onBack,
  onForward,
}: BottomNavControlsProps) {
  return (
    <div
      className={`${
        embedded ? "absolute" : "fixed"
      } bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 flex items-center gap-2`}
    >
      {/* Joined Up / Down Arrow Pill */}
      <div
        className="inline-flex items-center overflow-hidden shadow-md border border-black/15"
        style={{
          backgroundColor: buttonColor,
          color: buttonTextColor,
          borderRadius: buttonRadius === "9999px" ? "8px" : buttonRadius,
        }}
      >
        <button
          type="button"
          disabled={!canGoBack}
          onClick={onBack}
          title="Previous question (Arrow Up)"
          aria-label="Previous question"
          className="p-2.5 hover:bg-black/15 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-current opacity-25" />
        <button
          type="button"
          disabled={!canGoForward}
          onClick={onForward}
          title="Next question (Arrow Down)"
          aria-label="Next question"
          className="p-2.5 hover:bg-black/15 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {showPoweredBy && (
        <div
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium shadow-md border border-black/15 backdrop-blur-xs"
          style={{
            backgroundColor: buttonColor,
            color: buttonTextColor,
            borderRadius: buttonRadius === "9999px" ? "8px" : buttonRadius,
          }}
        >
          <span className="opacity-75">Powered by</span>
          <span className="font-semibold">Typeform</span>
        </div>
      )}
    </div>
  );
}
