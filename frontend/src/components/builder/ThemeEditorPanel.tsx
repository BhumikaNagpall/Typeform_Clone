"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { ThemeConfig, ThemeFontFamily, ThemePreset } from "@/types/form";
import {
  THEME_FONT_OPTIONS,
  THEME_SWATCH_PALETTE,
} from "@/lib/theme-utils";

interface ThemeEditorPanelProps {
  theme: ThemeConfig;
  presets: ThemePreset[];
  selectedPresetId: string | null;
  onApplyPreset: (preset: ThemePreset) => void;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
}

export function ThemeEditorPanel({
  theme,
  presets,
  selectedPresetId,
  onApplyPreset,
  onUpdateTheme,
}: ThemeEditorPanelProps) {
  const [subTab, setSubTab] = useState<"gallery" | "custom">("gallery");

  const renderColorRow = (
    label: string,
    field: keyof Pick<
      ThemeConfig,
      "background_color" | "question_color" | "answer_color" | "button_color" | "button_text_color"
    >
  ) => {
    const val = theme[field];
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--tf-text-secondary)]">
            {label}
          </span>
          <span className="font-mono text-[11px] uppercase">{val}</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={val.startsWith("#") && val.length === 7 ? val : "#262627"}
            onChange={(e) =>
              onUpdateTheme({ [field]: e.target.value.toUpperCase() })
            }
            className="w-8 h-8 rounded-md border border-[var(--tf-border)] bg-transparent cursor-pointer shrink-0"
            aria-label={label}
          />
          <input
            type="text"
            value={val}
            onChange={(e) => onUpdateTheme({ [field]: e.target.value })}
            className="flex-1 px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs font-mono outline-none"
          />
        </div>
        {/* 9 Typeform Preset Swatches */}
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {THEME_SWATCH_PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onUpdateTheme({ [field]: hex })}
              className={`w-5 h-5 rounded-full border transition cursor-pointer ${
                val.toUpperCase() === hex
                  ? "ring-2 ring-offset-1 ring-[var(--tf-text-primary)] border-white"
                  : "border-black/15"
              }`}
              style={{ backgroundColor: hex }}
              title={hex}
              aria-label={`Set ${label} to ${hex}`}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-lg bg-[var(--tf-bg-elevated)] p-1 text-xs font-medium">
        <button
          type="button"
          onClick={() => setSubTab("gallery")}
          className={`py-1.5 rounded-md cursor-pointer transition ${
            subTab === "gallery"
              ? "bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-xs"
              : "text-[var(--tf-text-secondary)]"
          }`}
        >
          Gallery ({presets.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("custom")}
          className={`py-1.5 rounded-md cursor-pointer transition ${
            subTab === "custom"
              ? "bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-xs"
              : "text-[var(--tf-text-secondary)]"
          }`}
        >
          Customize
        </button>
      </div>

      {subTab === "gallery" ? (
        <div className="grid grid-cols-2 gap-2.5">
          {presets.map((preset) => {
            const active =
              selectedPresetId === preset.id || theme.name === preset.name;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className={`rounded-xl border p-2.5 text-left transition cursor-pointer relative ${
                  active
                    ? "border-[var(--tf-text-primary)] ring-1 ring-[var(--tf-text-primary)]"
                    : "border-[var(--tf-border)] hover:border-neutral-400"
                }`}
              >
                <div
                  className="h-16 rounded-lg p-2 flex flex-col justify-between mb-2 border border-black/10"
                  style={{
                    backgroundColor: preset.config.background_color,
                    backgroundImage:
                      preset.config.background_gradient || undefined,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[11px] font-semibold"
                      style={{ color: preset.config.question_color }}
                    >
                      Question
                    </span>
                    {active && (
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[10px]"
                      style={{ color: preset.config.answer_color }}
                    >
                      Answer
                    </span>
                    <span
                      className="px-1.5 py-0.5 text-[9px] font-semibold"
                      style={{
                        backgroundColor: preset.config.button_color,
                        color: preset.config.button_text_color,
                        borderRadius: preset.config.button_radius,
                      }}
                    >
                      OK
                    </span>
                  </div>
                </div>
                <p className="text-xs font-medium truncate">{preset.name}</p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {renderColorRow("Background", "background_color")}
          {renderColorRow("Questions", "question_color")}
          {renderColorRow("Answers", "answer_color")}
          {renderColorRow("Buttons", "button_color")}
          {renderColorRow("Button text", "button_text_color")}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
              Background gradient (CSS optional)
            </label>
            <input
              type="text"
              value={theme.background_gradient}
              onChange={(e) =>
                onUpdateTheme({ background_gradient: e.target.value })
              }
              placeholder="e.g., linear-gradient(135deg, #FF7E5F, #FEB47B)"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
              Background image URL
            </label>
            <input
              type="url"
              value={theme.background_image_url}
              onChange={(e) =>
                onUpdateTheme({ background_image_url: e.target.value })
              }
              placeholder="https://images.unsplash.com/..."
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
              Font family
            </label>
            <select
              value={theme.font_family}
              onChange={(e) =>
                onUpdateTheme({
                  font_family: e.target.value as ThemeFontFamily,
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
            >
              {THEME_FONT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
              Button corner radius
            </label>
            <div className="grid grid-cols-4 gap-1.5 text-xs">
              {(["0px", "4px", "8px", "9999px"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onUpdateTheme({ button_radius: r })}
                  className={`py-1.5 rounded-md border cursor-pointer ${
                    theme.button_radius === r
                      ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] font-semibold"
                      : "border-[var(--tf-border)]"
                  }`}
                >
                  {r === "9999px" ? "Pill" : r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
                Alignment
              </label>
              <div className="grid grid-cols-2 gap-1 text-xs">
                {(["left", "center"] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => onUpdateTheme({ alignment: align })}
                    className={`py-1.5 rounded-md border capitalize cursor-pointer ${
                      theme.alignment === align
                        ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] font-semibold"
                        : "border-[var(--tf-border)]"
                    }`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
                Text size
              </label>
              <div className="grid grid-cols-3 gap-1 text-xs">
                {(["sm", "md", "lg"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onUpdateTheme({ size: sz })}
                    className={`py-1.5 rounded-md border uppercase cursor-pointer ${
                      theme.size === sz
                        ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] font-semibold"
                        : "border-[var(--tf-border)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
