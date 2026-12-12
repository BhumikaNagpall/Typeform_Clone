"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Accessibility,
  ChevronDown,
  Clock,
  Heart,
  History,
  Languages,
  Monitor,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Settings,
  Smartphone,
  Star,
  ThumbsUp,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  ChoiceOption,
  EndingScreen,
  FormDetail,
  FormSettingsConfig,
  Question,
  WelcomeScreenConfig,
} from "@/types/form";
import { getThemeCanvasStyle } from "@/lib/theme-utils";
import { SelectedNode } from "./QuestionOutlineSidebar";

interface BuilderStagePreviewProps {
  form: FormDetail;
  selected: SelectedNode;
  viewport: "desktop" | "mobile";
  saving: boolean;
  rightPanelOpen: boolean;
  questionMediaMode?: "text" | "video";
  onToggleRightPanel: () => void;
  onChangeViewport: (vp: "desktop" | "mobile") => void;
  onOpenAddModal: () => void;
  onOpenDesignTab: () => void;
  onOpenAddVideo?: () => void;
  onUpdateWelcome: (patch: Partial<WelcomeScreenConfig>) => void;
  onUpdateFormSettings: (patch: Partial<FormSettingsConfig>) => void;
  onUpdateQuestion: (id: string, patch: Partial<Question>) => void;
  onUpdateEnding: (id: string, patch: Partial<EndingScreen>) => void;
}

export function BuilderStagePreview({
  form,
  selected,
  viewport,
  saving,
  rightPanelOpen,
  questionMediaMode = "text",
  onToggleRightPanel,
  onChangeViewport,
  onOpenAddModal,
  onOpenDesignTab,
  onOpenAddVideo,
  onUpdateWelcome,
  onUpdateFormSettings,
  onUpdateQuestion,
  onUpdateEnding,
}: BuilderStagePreviewProps) {
  const [settingsPopover, setSettingsPopover] = useState(false);
  const [accessibilityPopover, setAccessibilityPopover] = useState(false);

  const theme = form.theme;
  const hasEmptyTitles = form.questions.some(
    (q) => !q.title || !q.title.trim()
  );
  const hasGoodContrast =
    theme.background_color.toUpperCase() !== theme.question_color.toUpperCase();
  const canvasStyle = getThemeCanvasStyle(theme);
  const alignClass =
    theme.alignment === "center"
      ? "text-center items-center"
      : "text-left items-start";
  const titleSizeClass =
    theme.size === "lg"
      ? "text-2xl sm:text-3xl"
      : theme.size === "sm"
      ? "text-lg sm:text-xl"
      : "text-xl sm:text-2xl";

  const activeQuestionIndex =
    selected.kind === "question"
      ? form.questions.findIndex((q) => q.id === selected.id)
      : -1;
  const activeQuestion =
    activeQuestionIndex >= 0 ? form.questions[activeQuestionIndex] : null;
  const activeEnding =
    selected.kind === "ending"
      ? form.endings.find((e) => e.id === selected.id) || form.endings[0]
      : null;

  const updateChoiceLabel = (
    q: Question,
    choiceId: string,
    newLabel: string
  ) => {
    const choices = (q.settings.choices || []).map((c) =>
      c.id === choiceId ? { ...c, label: newLabel } : c
    );
    onUpdateQuestion(q.id, { settings: { ...q.settings, choices } });
  };

  const addChoice = (q: Question) => {
    const existing = q.settings.choices || [];
    const nextChoice: ChoiceOption = {
      id: `c-${Date.now().toString(36)}`,
      label: `Option ${existing.length + 1}`,
    };
    onUpdateQuestion(q.id, {
      settings: { ...q.settings, choices: [...existing, nextChoice] },
    });
  };

  const removeChoice = (q: Question, choiceId: string) => {
    const existing = q.settings.choices || [];
    if (existing.length <= 1) return;
    onUpdateQuestion(q.id, {
      settings: {
        ...q.settings,
        choices: existing.filter((c) => c.id !== choiceId),
      },
    });
  };

  return (
    <section className="flex-1 flex flex-col bg-[var(--tf-bg-page)] min-w-0 overflow-hidden">
      {/* Floating Secondary Toolbar (matching Typeform builder toolbar) */}
      <div className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xs">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add content</span>
          </button>

          <button
            type="button"
            onClick={onOpenDesignTab}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Design</span>
          </button>

          <div className="h-4 w-px bg-[var(--tf-border)] mx-0.5" />

          <button
            type="button"
            onClick={() => onChangeViewport("desktop")}
            title="Desktop view"
            className={`p-1.5 rounded-lg cursor-pointer ${
              viewport === "desktop"
                ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeViewport("mobile")}
            title="Mobile view"
            className={`p-1.5 rounded-lg cursor-pointer ${
              viewport === "mobile"
                ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-[var(--tf-border)] mx-0.5" />

          <Link
            href={`/preview/${form.id}`}
            title="Run full interactive preview"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)]"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Preview</span>
          </Link>

          <div className="h-4 w-px bg-[var(--tf-border)] mx-0.5" />

          {/* Accessibility Checker Popover (matching Image 6) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccessibilityPopover((v) => !v);
                setSettingsPopover(false);
              }}
              title="Check accessibility"
              className={`p-1.5 rounded-lg cursor-pointer ${
                accessibilityPopover
                  ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                  : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)]"
              }`}
            >
              <Accessibility className="w-3.5 h-3.5" />
            </button>

            {accessibilityPopover && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setAccessibilityPopover(false)}
                />
                <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-72 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl p-4 z-40 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-1">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold">
                      <Accessibility className="w-4 h-4" />
                      Accessibility
                    </span>
                    <button
                      type="button"
                      onClick={() => setAccessibilityPopover(false)}
                      className="p-0.5 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {[
                    {
                      label: "Color",
                      ok: hasGoodContrast,
                      okText: "All clear!",
                      warnText: "Low contrast",
                    },
                    { label: "Alt text", ok: true, okText: "All clear!", warnText: "" },
                    {
                      label: "Content",
                      ok: !hasEmptyTitles,
                      okText: "All clear!",
                      warnText: "Empty title",
                    },
                    { label: "Other", ok: true, okText: "All clear!", warnText: "" },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between py-2 border-t border-[var(--tf-border)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium">{row.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            row.ok
                              ? "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {row.ok ? row.okText : row.warnText}
                        </span>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            title="Version History (Auto-saved in SQLite)"
            onClick={() => setSettingsPopover(false)}
            className="hidden sm:inline-flex p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            title="Translations"
            onClick={() => setSettingsPopover(false)}
            className="hidden sm:inline-flex p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setSettingsPopover((v) => !v);
                setAccessibilityPopover(false);
              }}
              title="Form settings"
              className={`p-1.5 rounded-lg cursor-pointer ${
                settingsPopover
                  ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                  : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)]"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            {settingsPopover && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setSettingsPopover(false)}
                />
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl p-3.5 z-40 space-y-2 text-xs">
                  <p className="font-semibold text-[var(--tf-text-secondary)] uppercase tracking-wider text-[11px]">
                    Form Settings
                  </p>
                  {(
                    [
                      { key: "show_progress_bar", label: "Progress bar" },
                      {
                        key: "show_question_numbers",
                        label: "Question numbers",
                      },
                      {
                        key: "allow_keyboard_nav",
                        label: "Keyboard navigation",
                      },
                      {
                        key: "show_powered_by",
                        label: "Powered by Typeform badge",
                      },
                    ] as const
                  ).map((item) => {
                    const checked = form.settings[item.key];
                    return (
                      <label
                        key={item.key}
                        className="flex items-center justify-between py-1 cursor-pointer"
                      >
                        <span>{item.label}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            onUpdateFormSettings({
                              [item.key]: e.target.checked,
                            })
                          }
                          className="rounded accent-[#026451]"
                        />
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleRightPanel}
            title={rightPanelOpen ? "Hide settings panel" : "Show settings panel"}
            className="p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            {rightPanelOpen ? (
              <PanelRightClose className="w-3.5 h-3.5" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <span className="text-xs text-[var(--tf-text-secondary)] px-2">
          {saving ? "Saving changes..." : "All changes saved"}
        </span>
      </div>

      {/* Live Interactive WYSIWYG Stage */}
      <div className="flex-1 px-4 pb-6 flex items-center justify-center overflow-y-auto">
        <div
          style={canvasStyle}
          className={`relative rounded-2xl border border-[var(--tf-border)] shadow-md transition-all duration-300 flex flex-col justify-center overflow-y-auto ${
            viewport === "mobile"
              ? "w-[360px] min-h-[560px] max-h-[640px] px-6 py-10"
              : "w-full max-w-[820px] min-h-[460px] px-8 sm:px-14 py-12"
          }`}
        >
          {/* Progress Bar Preview */}
          {form.settings.show_progress_bar && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-black/10">
              <div
                className="h-full transition-all"
                style={{
                  backgroundColor: theme.button_color,
                  width:
                    selected.kind === "welcome"
                      ? "0%"
                      : selected.kind === "ending"
                      ? "100%"
                      : `${Math.round(
                          ((activeQuestionIndex + 1) /
                            Math.max(1, form.questions.length)) *
                            100
                        )}%`,
                }}
              />
            </div>
          )}

          {/* WELCOME SCREEN INLINE EDITOR (centered like Typeform's Welcome card) */}
          {selected.kind === "welcome" && (
            <div className="w-full max-w-xl mx-auto flex flex-col gap-4 text-center items-center">
              {!form.welcome_screen.enabled && (
                <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 font-medium">
                  Welcome screen is disabled (toggle On in right panel)
                </span>
              )}
              <input
                type="text"
                value={form.welcome_screen.title}
                onChange={(e) => onUpdateWelcome({ title: e.target.value })}
                placeholder="Welcome title..."
                className={`w-full bg-transparent font-semibold outline-none border-b border-transparent focus:border-current/40 pb-1 text-center ${titleSizeClass}`}
                style={{ color: theme.question_color }}
              />
              <textarea
                rows={2}
                value={form.welcome_screen.description}
                onChange={(e) =>
                  onUpdateWelcome({ description: e.target.value })
                }
                placeholder="Add an optional welcome description..."
                className="w-full bg-transparent text-base opacity-80 outline-none resize-none border-b border-transparent focus:border-current/30 text-center"
                style={{ color: theme.question_color }}
              />
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <span
                  className="px-5 py-2.5 text-sm font-semibold shadow-sm"
                  style={{
                    backgroundColor: theme.button_color,
                    color: theme.button_text_color,
                    borderRadius: theme.button_radius,
                  }}
                >
                  {form.welcome_screen.button_text || "Let's get started"}
                </span>
              </div>
              {form.welcome_screen.show_time_to_complete && (
                <div className="inline-flex items-center gap-1.5 text-xs opacity-70">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    Takes {Math.max(1, Math.ceil(form.questions.length * 0.4))}{" "}
                    {Math.ceil(form.questions.length * 0.4) === 1
                      ? "minute"
                      : "minutes"}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* QUESTION INLINE EDITOR */}
          {activeQuestion && (
            <div
              className={`w-full mx-auto ${
                questionMediaMode === "video" && viewport === "desktop"
                  ? "grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-3xl"
                  : `max-w-xl flex flex-col gap-4 ${alignClass}`
              }`}
            >
              {questionMediaMode === "video" && viewport === "desktop" && (
                <div className="min-h-[340px] h-full rounded-xl bg-[#E4E4E7] dark:bg-[var(--tf-bg-elevated)] flex items-center justify-center p-6">
                  <button
                    type="button"
                    onClick={onOpenAddVideo}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#262627] text-white text-xs font-medium shadow-xs hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add video</span>
                  </button>
                </div>
              )}
              <div className={`w-full flex flex-col gap-4 ${alignClass}`}>
              <div className="w-full space-y-2">
                {form.settings.show_question_numbers && (
                  <span
                    className="inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold shadow-xs"
                    style={{
                      backgroundColor: theme.button_color,
                      color: theme.button_text_color,
                    }}
                  >
                    {activeQuestionIndex + 1}
                  </span>
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start gap-1">
                    <input
                      type="text"
                      value={activeQuestion.title}
                      onChange={(e) =>
                        onUpdateQuestion(activeQuestion.id, {
                          title: e.target.value,
                        })
                      }
                      placeholder="Your question here..."
                      className={`w-full bg-transparent font-medium outline-none border-b border-transparent focus:border-current/40 pb-0.5 ${titleSizeClass}`}
                      style={{ color: theme.question_color }}
                    />
                    {activeQuestion.required && (
                      <span
                        className="text-lg font-bold shrink-0"
                        style={{ color: theme.answer_color }}
                      >
                        *
                      </span>
                    )}
                  </div>

                  <input
                    type="text"
                    value={activeQuestion.description}
                    onChange={(e) =>
                      onUpdateQuestion(activeQuestion.id, {
                        description: e.target.value,
                      })
                    }
                    placeholder="Description (optional)"
                    className="w-full bg-transparent text-sm italic opacity-70 outline-none border-b border-transparent focus:border-current/30"
                    style={{ color: theme.question_color }}
                  />
                </div>
              </div>

              {/* Type-specific Live Preview */}
              <div className="w-full pt-2 space-y-3">
                {(activeQuestion.type === "short_text" ||
                  activeQuestion.type === "email" ||
                  activeQuestion.type === "number") && (
                  <div
                    className="w-full border-b-2 pb-2 text-lg opacity-65"
                    style={{
                      borderColor: theme.answer_color,
                      color: theme.answer_color,
                    }}
                  >
                    {activeQuestion.settings.placeholder ||
                      (activeQuestion.type === "email"
                        ? "name@example.com"
                        : activeQuestion.type === "number"
                        ? "Type a number..."
                        : "Type your answer here...")}
                  </div>
                )}

                {activeQuestion.type === "long_text" && (
                  <div
                    className="w-full border-b-2 pb-6 text-base opacity-65"
                    style={{
                      borderColor: theme.answer_color,
                      color: theme.answer_color,
                    }}
                  >
                    {activeQuestion.settings.placeholder ||
                      "Type your detailed answer here..."}
                  </div>
                )}

                {(activeQuestion.type === "multiple_choice" ||
                  activeQuestion.type === "dropdown") && (
                  <div className="space-y-2 w-full">
                    {activeQuestion.type === "dropdown" && (
                      <div
                        className="flex items-center justify-between border-b-2 pb-2 text-base opacity-70 mb-2"
                        style={{
                          borderColor: theme.answer_color,
                          color: theme.answer_color,
                        }}
                      >
                        <span>Type or select an option</span>
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    )}
                    {(activeQuestion.settings.choices || []).map((c, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      return (
                        <div
                          key={c.id}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg border transition"
                          style={{
                            borderColor: `${theme.answer_color}45`,
                            backgroundColor: `${theme.answer_color}12`,
                            color: theme.answer_color,
                          }}
                        >
                          <span
                            className="w-6 h-6 rounded text-xs font-semibold flex items-center justify-center border shrink-0"
                            style={{ borderColor: `${theme.answer_color}60` }}
                          >
                            {letter}
                          </span>
                          <input
                            type="text"
                            value={c.label}
                            onChange={(e) =>
                              updateChoiceLabel(
                                activeQuestion,
                                c.id,
                                e.target.value
                              )
                            }
                            className="flex-1 bg-transparent text-sm font-medium outline-none"
                          />
                          {(activeQuestion.settings.choices || []).length >
                            1 && (
                            <button
                              type="button"
                              onClick={() => removeChoice(activeQuestion, c.id)}
                              className="opacity-50 hover:opacity-100 cursor-pointer"
                              aria-label="Remove choice"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => addChoice(activeQuestion)}
                      className="text-xs font-medium underline opacity-80 hover:opacity-100 cursor-pointer"
                      style={{ color: theme.answer_color }}
                    >
                      + Add choice
                    </button>
                  </div>
                )}

                {activeQuestion.type === "yes_no" && (
                  <div className="flex flex-wrap gap-3">
                    {[
                      {
                        key: "Y",
                        label: activeQuestion.settings.yes_label || "Yes",
                      },
                      {
                        key: "N",
                        label: activeQuestion.settings.no_label || "No",
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="min-w-[130px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border"
                        style={{
                          borderColor: `${theme.answer_color}50`,
                          backgroundColor: `${theme.answer_color}12`,
                          color: theme.answer_color,
                        }}
                      >
                        <span
                          className="w-6 h-6 rounded text-xs font-semibold flex items-center justify-center border"
                          style={{ borderColor: `${theme.answer_color}60` }}
                        >
                          {item.key}
                        </span>
                        <span className="text-sm font-medium">
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeQuestion.type === "rating" && (
                  <div className="flex flex-wrap gap-2">
                    {Array.from(
                      { length: activeQuestion.settings.max_rating || 5 },
                      (_, i) => i + 1
                    ).map((num) => {
                      const shape = activeQuestion.settings.shape || "star";
                      return (
                        <div
                          key={num}
                          className="flex flex-col items-center gap-1 px-2.5 py-2 rounded-lg border"
                          style={{
                            borderColor: `${theme.answer_color}45`,
                            color: theme.answer_color,
                          }}
                        >
                          {shape === "heart" ? (
                            <Heart className="w-5 h-5" />
                          ) : shape === "thumb" ? (
                            <ThumbsUp className="w-5 h-5" />
                          ) : (
                            <Star className="w-5 h-5" />
                          )}
                          <span className="text-[11px] font-medium">{num}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeQuestion.type === "file_upload" && (
                  <div
                    className="w-full rounded-xl border-2 border-dashed p-6 text-center space-y-1.5"
                    style={{
                      borderColor: `${theme.answer_color}50`,
                      color: theme.answer_color,
                    }}
                  >
                    <UploadCloud className="w-6 h-6 mx-auto opacity-80" />
                    <p className="text-sm font-medium">
                      Choose file or drag here
                    </p>
                    <p className="text-xs opacity-70">
                      Max {activeQuestion.settings.max_size_mb || 10} MB
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <span
                  className="px-4 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: theme.button_color,
                    color: theme.button_text_color,
                    borderRadius: theme.button_radius,
                  }}
                >
                  OK ✓
                </span>
                <span className="text-xs opacity-70">press Enter ↵</span>
              </div>
              </div>
            </div>
          )}

          {/* ENDING SCREEN INLINE EDITOR */}
          {activeEnding && (
            <div className={`w-full max-w-xl mx-auto flex flex-col gap-4 ${alignClass}`}>
              <span className="text-xs font-semibold uppercase tracking-wider opacity-70">
                Ending Screen
              </span>
              <input
                type="text"
                value={activeEnding.title}
                onChange={(e) =>
                  onUpdateEnding(activeEnding.id, { title: e.target.value })
                }
                placeholder="Thank you title..."
                className={`w-full bg-transparent font-semibold outline-none border-b border-transparent focus:border-current/40 pb-1 ${titleSizeClass} ${
                  theme.alignment === "center" ? "text-center" : "text-left"
                }`}
                style={{ color: theme.question_color }}
              />
              <textarea
                rows={2}
                value={activeEnding.description}
                onChange={(e) =>
                  onUpdateEnding(activeEnding.id, {
                    description: e.target.value,
                  })
                }
                placeholder="Add an ending message..."
                className={`w-full bg-transparent text-base opacity-80 outline-none resize-none border-b border-transparent focus:border-current/30 ${
                  theme.alignment === "center" ? "text-center" : "text-left"
                }`}
                style={{ color: theme.question_color }}
              />
              {activeEnding.button_text && (
                <span
                  className="px-5 py-2.5 text-sm font-semibold"
                  style={{
                    backgroundColor: theme.button_color,
                    color: theme.button_text_color,
                    borderRadius: theme.button_radius,
                  }}
                >
                  {activeEnding.button_text}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
