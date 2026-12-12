"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  DoorOpen,
  Gem,
  HelpCircle,
  Palette,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import {
  EndingScreen,
  FormDetail,
  LogicRule,
  Question,
  ThemeConfig,
  ThemePreset,
  WelcomeScreenConfig,
} from "@/types/form";
import { getQuestionMeta, QUESTION_CATALOG } from "./questionCatalog";
import { QuestionTypeIcon } from "./AddContentModal";
import { TypeformEndingIcon } from "@/components/layout/TypeformLogo";
import { SelectedNode } from "./QuestionOutlineSidebar";
import { ThemeEditorPanel } from "./ThemeEditorPanel";
import { LogicRuleEditor } from "./LogicRuleEditor";

interface QuestionSettingsPanelProps {
  form: FormDetail;
  selected: SelectedNode;
  activeRightTab: "question" | "design" | "logic";
  questionMediaMode?: "text" | "video";
  presets: ThemePreset[];
  onChangeRightTab: (tab: "question" | "design" | "logic") => void;
  onChangeQuestionMediaMode?: (mode: "text" | "video") => void;
  onUpdateWelcome: (patch: Partial<WelcomeScreenConfig>) => void;
  onUpdateQuestion: (id: string, patch: Partial<Question>) => void;
  onUpdateEnding: (id: string, patch: Partial<EndingScreen>) => void;
  onDeleteEnding: (id: string) => void;
  onApplyPreset: (preset: ThemePreset) => void;
  onUpdateTheme: (patch: Partial<ThemeConfig>) => void;
  onCreateRule: (payload: Omit<LogicRule, "id" | "form">) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
  onShowComingSoon?: (title: string, description: string) => void;
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between py-1.5 text-xs cursor-pointer select-none">
      <span className="font-medium text-[var(--tf-text-primary)]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-9 h-5 rounded-full transition relative cursor-pointer ${
          checked
            ? "bg-[var(--tf-emerald)]"
            : "bg-neutral-300 dark:bg-neutral-600"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}

export function QuestionSettingsPanel({
  form,
  selected,
  activeRightTab,
  questionMediaMode = "text",
  presets,
  onChangeRightTab,
  onChangeQuestionMediaMode,
  onUpdateWelcome,
  onUpdateQuestion,
  onUpdateEnding,
  onDeleteEnding,
  onApplyPreset,
  onUpdateTheme,
  onCreateRule,
  onDeleteRule,
  onShowComingSoon,
}: QuestionSettingsPanelProps) {
  const [answerDropdownOpen, setAnswerDropdownOpen] = useState(false);
  const [answerSearch, setAnswerSearch] = useState("");
  const [delayInteraction, setDelayInteraction] = useState(false);
  const [delayTooltipOpen, setDelayTooltipOpen] = useState(false);

  const activeQuestion =
    selected.kind === "question"
      ? form.questions.find((q) => q.id === selected.id) || null
      : null;

  const activeEnding =
    selected.kind === "ending"
      ? form.endings.find((e) => e.id === selected.id) || null
      : null;

  return (
    <aside className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--tf-border)] bg-[var(--tf-bg-page)] flex flex-col overflow-hidden">
      {/* Contextual Top Header (matching Typeform's block-focused right inspector) */}
      {activeRightTab !== "question" && (
        <div className="px-4 py-2.5 bg-[var(--tf-bg-surface)] border-b border-[var(--tf-border)] flex items-center justify-between text-xs font-semibold">
          <button
            type="button"
            onClick={() => onChangeRightTab("question")}
            className="inline-flex items-center gap-1.5 text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <span className="inline-flex items-center gap-1.5">
            {activeRightTab === "design" && <Palette className="w-3.5 h-3.5" />}
            <span>{activeRightTab === "design" ? "Design & Themes" : "Logic Rules"}</span>
          </span>
          <span className="w-10" />
        </div>
      )}

      {/* Panel Body (Card-based layout matching Typeform right panel) */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3">
        {activeRightTab === "question" && activeQuestion && (
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3.5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1">
                <span>Question</span>
                <HelpCircle className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              </span>
            </div>
            <div className="grid grid-cols-2 rounded-lg bg-[var(--tf-bg-elevated)] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => onChangeQuestionMediaMode?.("text")}
                className={`py-1 rounded-md text-center transition cursor-pointer ${
                  questionMediaMode === "text"
                    ? "bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-xs"
                    : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
                }`}
              >
                Text
              </button>
              <button
                type="button"
                onClick={() => onChangeQuestionMediaMode?.("video")}
                className={`py-1 rounded-md inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                  questionMediaMode === "video"
                    ? "bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-xs"
                    : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
                }`}
              >
                <Video className="w-3 h-3" />
                <span>Video</span>
              </button>
            </div>

            {questionMediaMode === "video" && (
              <div className="space-y-2.5 pt-1 border-t border-[var(--tf-border)]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span>Add video</span>
                    <Gem className="w-3.5 h-3.5 text-[#059669]" />
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onShowComingSoon?.(
                        "Add Video Prompt",
                        "Record or upload video prompts directly inside questions with auto-captions. Coming soon in Pro!"
                      )
                    }
                    className="p-1 rounded-md border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    aria-label="Add video"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="relative flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-[var(--tf-text-secondary)]">
                    <span>Delay interaction</span>
                    <button
                      type="button"
                      onMouseEnter={() => setDelayTooltipOpen(true)}
                      onMouseLeave={() => setDelayTooltipOpen(false)}
                      onClick={() => setDelayTooltipOpen((v) => !v)}
                      className="text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
                      aria-label="Delay interaction info"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </button>
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={delayInteraction}
                    onClick={() => setDelayInteraction((v) => !v)}
                    className={`w-9 h-5 rounded-full transition relative cursor-pointer ${
                      delayInteraction
                        ? "bg-[var(--tf-emerald)]"
                        : "bg-neutral-300 dark:bg-neutral-600"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                        delayInteraction ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>

                  {delayTooltipOpen && (
                    <div className="absolute right-0 bottom-7 z-40 w-56 rounded-lg bg-[#262627] text-white p-2.5 text-[11px] leading-relaxed shadow-xl">
                      Specify a delay from the moment the video starts playing
                      before people can answer. The countdown begins only when
                      the video is played.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        {activeRightTab === "design" && (
          <ThemeEditorPanel
            theme={form.theme}
            presets={presets}
            selectedPresetId={form.theme_preset}
            onApplyPreset={onApplyPreset}
            onUpdateTheme={onUpdateTheme}
          />
        )}

        {activeRightTab === "logic" && (
          <>
            {activeQuestion ? (
              <LogicRuleEditor
                question={activeQuestion}
                allQuestions={form.questions}
                endings={form.endings}
                rules={form.logic_rules}
                onCreateRule={onCreateRule}
                onDeleteRule={onDeleteRule}
              />
            ) : (
              <p className="text-xs text-[var(--tf-text-secondary)]">
                Select a question from the left outline to configure conditional
                logic jumps for it, or open the <strong>Workflow</strong> tab to
                view all form branching rules.
              </p>
            )}
          </>
        )}

        {activeRightTab === "question" && (
          <>
            {/* Welcome Screen Settings (matching 00:32 Typeform Welcome card) */}
            {selected.kind === "welcome" && (
              <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3.5 space-y-2.5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-semibold pb-1 border-b border-[var(--tf-border)]">
                  <DoorOpen className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                  <span>Welcome Screen</span>
                </div>
                <ToggleRow
                  label="Show Welcome screen"
                  checked={form.welcome_screen.enabled}
                  onChange={(v) => onUpdateWelcome({ enabled: v })}
                />
                <ToggleRow
                  label="Time to complete"
                  checked={form.welcome_screen.show_time_to_complete}
                  onChange={(v) =>
                    onUpdateWelcome({ show_time_to_complete: v })
                  }
                />
                <div className="pt-1 space-y-1">
                  <div className="flex items-center justify-between text-xs text-[var(--tf-text-secondary)]">
                    <span>Button</span>
                    <span>
                      {(form.welcome_screen.button_text || "").length}/24
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={24}
                    value={form.welcome_screen.button_text}
                    onChange={(e) =>
                      onUpdateWelcome({ button_text: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                  />
                </div>
              </div>
            )}

            {/* Question Settings */}
            {activeQuestion && (
              <div className="space-y-4">
                <div className="relative rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3.5 space-y-2 shadow-xs">
                  <label className="block text-xs font-semibold text-[var(--tf-text-primary)]">
                    Answer
                  </label>
                  {(() => {
                    const activeMeta = getQuestionMeta(activeQuestion.type);
                    const filteredCatalog = QUESTION_CATALOG.filter((item) =>
                      item.label
                        .toLowerCase()
                        .includes(answerSearch.trim().toLowerCase())
                    );
                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => setAnswerDropdownOpen((v) => !v)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] hover:bg-[var(--tf-bg-elevated)] text-xs font-medium cursor-pointer"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: activeMeta.badgeBg,
                                color: activeMeta.badgeText,
                              }}
                            >
                              <QuestionTypeIcon
                                type={activeQuestion.type}
                                className="w-3.5 h-3.5"
                              />
                            </span>
                            <span className="truncate">{activeMeta.label}</span>
                          </span>
                          <ChevronDown className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] shrink-0" />
                        </button>

                        {answerDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-30"
                              onClick={() => setAnswerDropdownOpen(false)}
                            />
                            <div className="absolute left-3 right-3 top-[74px] z-40 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl overflow-hidden">
                              <div className="p-2 border-b border-[var(--tf-border)] flex items-center gap-2">
                                <Search className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                                <input
                                  type="text"
                                  autoFocus
                                  value={answerSearch}
                                  onChange={(e) =>
                                    setAnswerSearch(e.target.value)
                                  }
                                  placeholder="Search question types..."
                                  className="w-full bg-transparent text-xs outline-none"
                                />
                              </div>
                              <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
                                {filteredCatalog.map((item) => (
                                  <button
                                    key={item.type}
                                    type="button"
                                    onClick={() => {
                                      setAnswerDropdownOpen(false);
                                      setAnswerSearch("");
                                      if (item.type === "payment") {
                                        onShowComingSoon?.(
                                          "Stripe Payment Question",
                                          "Native Stripe checkout blocks are coming soon! All other question types are live today."
                                        );
                                      } else {
                                        onUpdateQuestion(activeQuestion.id, {
                                          type: item.type,
                                        });
                                      }
                                    }}
                                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                                      item.type === activeQuestion.type
                                        ? "bg-[var(--tf-bg-elevated)] font-semibold"
                                        : "hover:bg-[var(--tf-bg-elevated)]"
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span
                                        className="w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                                        style={{
                                          backgroundColor: item.badgeBg,
                                          color: item.badgeText,
                                        }}
                                      >
                                        <QuestionTypeIcon
                                          type={item.type}
                                          className="w-3.5 h-3.5"
                                        />
                                      </span>
                                      <span className="truncate">
                                        {item.label}
                                      </span>
                                    </span>
                                    {item.isPro && (
                                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                                        <Sparkles className="w-2.5 h-2.5" />
                                        Soon
                                      </span>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </>
                    );
                  })()}
                </div>

                <div className="rounded-xl border border-[var(--tf-border)] p-3.5 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--tf-text-secondary)]">
                    Question settings
                  </p>

                  <ToggleRow
                    label="Required"
                    checked={activeQuestion.required}
                    onChange={(v) =>
                      onUpdateQuestion(activeQuestion.id, { required: v })
                    }
                  />

                  <div className="space-y-1 pt-1">
                    <label className="block text-xs text-[var(--tf-text-secondary)]">
                      Description / Help text
                    </label>
                    <input
                      type="text"
                      value={activeQuestion.description}
                      onChange={(e) =>
                        onUpdateQuestion(activeQuestion.id, {
                          description: e.target.value,
                        })
                      }
                      placeholder="Add helpful context..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                    />
                  </div>

                  {/* Text / Email placeholder & max_length */}
                  {(activeQuestion.type === "short_text" ||
                    activeQuestion.type === "long_text" ||
                    activeQuestion.type === "email") && (
                    <>
                      <div className="space-y-1 pt-1">
                        <label className="block text-xs text-[var(--tf-text-secondary)]">
                          Placeholder text
                        </label>
                        <input
                          type="text"
                          value={activeQuestion.settings.placeholder || ""}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                placeholder: e.target.value,
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                      {activeQuestion.type !== "email" && (
                        <div className="space-y-1 pt-1">
                          <label className="block text-xs text-[var(--tf-text-secondary)]">
                            Max characters
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            value={activeQuestion.settings.max_length || ""}
                            onChange={(e) =>
                              onUpdateQuestion(activeQuestion.id, {
                                settings: {
                                  ...activeQuestion.settings,
                                  max_length: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                },
                              })
                            }
                            placeholder="Unlimited"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                          />
                        </div>
                      )}
                    </>
                  )}

                  {/* Multiple choice & Dropdown */}
                  {(activeQuestion.type === "multiple_choice" ||
                    activeQuestion.type === "dropdown") && (
                    <div className="pt-2 space-y-2 border-t border-[var(--tf-border)]">
                      {activeQuestion.type === "multiple_choice" && (
                        <ToggleRow
                          label="Multiple selection"
                          checked={Boolean(
                            activeQuestion.settings.allow_multiple
                          )}
                          onChange={(v) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                allow_multiple: v,
                              },
                            })
                          }
                        />
                      )}
                      <ToggleRow
                        label="Randomize choices"
                        checked={Boolean(activeQuestion.settings.randomize)}
                        onChange={(v) =>
                          onUpdateQuestion(activeQuestion.id, {
                            settings: {
                              ...activeQuestion.settings,
                              randomize: v,
                            },
                          })
                        }
                      />
                      {activeQuestion.type === "multiple_choice" && (
                        <ToggleRow
                          label='"Other" option'
                          checked={Boolean(activeQuestion.settings.allow_other)}
                          onChange={(v) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                allow_other: v,
                              },
                            })
                          }
                        />
                      )}
                      <div className="pt-1 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[var(--tf-text-secondary)]">
                            Choices
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const list = activeQuestion.settings.choices || [];
                              onUpdateQuestion(activeQuestion.id, {
                                settings: {
                                  ...activeQuestion.settings,
                                  choices: [
                                    ...list,
                                    {
                                      id: `c-${Date.now().toString(36)}`,
                                      label: `Option ${list.length + 1}`,
                                    },
                                  ],
                                },
                              });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-medium hover:underline cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Add
                          </button>
                        </div>
                        {(activeQuestion.settings.choices || []).map(
                          (choice) => (
                            <div
                              key={choice.id}
                              className="flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                value={choice.label}
                                onChange={(e) => {
                                  const next = (
                                    activeQuestion.settings.choices || []
                                  ).map((c) =>
                                    c.id === choice.id
                                      ? { ...c, label: e.target.value }
                                      : c
                                  );
                                  onUpdateQuestion(activeQuestion.id, {
                                    settings: {
                                      ...activeQuestion.settings,
                                      choices: next,
                                    },
                                  });
                                }}
                                className="flex-1 px-2.5 py-1 rounded border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                              />
                              {(activeQuestion.settings.choices || []).length >
                                1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = (
                                      activeQuestion.settings.choices || []
                                    ).filter((c) => c.id !== choice.id);
                                    onUpdateQuestion(activeQuestion.id, {
                                      settings: {
                                        ...activeQuestion.settings,
                                        choices: next,
                                      },
                                    });
                                  }}
                                  className="p-1 text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  )}

                  {/* Number bounds */}
                  {activeQuestion.type === "number" && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Min value
                        </label>
                        <input
                          type="number"
                          value={activeQuestion.settings.min ?? ""}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                min:
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Max value
                        </label>
                        <input
                          type="number"
                          value={activeQuestion.settings.max ?? ""}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                max:
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* Rating settings */}
                  {activeQuestion.type === "rating" && (
                    <div className="space-y-2 pt-1">
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Steps ({activeQuestion.settings.max_rating || 5})
                        </label>
                        <input
                          type="range"
                          min={3}
                          max={10}
                          value={activeQuestion.settings.max_rating || 5}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                max_rating: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Icon shape
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 text-xs">
                          {(["star", "heart", "thumb"] as const).map((sh) => (
                            <button
                              key={sh}
                              type="button"
                              onClick={() =>
                                onUpdateQuestion(activeQuestion.id, {
                                  settings: {
                                    ...activeQuestion.settings,
                                    shape: sh,
                                  },
                                })
                              }
                              className={`py-1.5 rounded border capitalize cursor-pointer ${
                                (activeQuestion.settings.shape || "star") === sh
                                  ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] font-semibold"
                                  : "border-[var(--tf-border)]"
                              }`}
                            >
                              {sh}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Yes / No labels */}
                  {activeQuestion.type === "yes_no" && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Yes label
                        </label>
                        <input
                          type="text"
                          value={activeQuestion.settings.yes_label || "Yes"}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                yes_label: e.target.value,
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          No label
                        </label>
                        <input
                          type="text"
                          value={activeQuestion.settings.no_label || "No"}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                no_label: e.target.value,
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* File upload settings */}
                  {activeQuestion.type === "file_upload" && (
                    <div className="space-y-2 pt-1">
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Max file size (MB)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={25}
                          value={activeQuestion.settings.max_size_mb || 10}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                max_size_mb: Number(e.target.value) || 10,
                              },
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[var(--tf-text-secondary)] mb-1">
                          Allowed extensions (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={(
                            activeQuestion.settings.allowed_extensions || []
                          ).join(", ")}
                          onChange={(e) =>
                            onUpdateQuestion(activeQuestion.id, {
                              settings: {
                                ...activeQuestion.settings,
                                allowed_extensions: e.target.value
                                  .split(",")
                                  .map((s) => s.trim().replace(/^\./, ""))
                                  .filter(Boolean),
                              },
                            })
                          }
                          placeholder="pdf, png, jpg, docx"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ending Screen Settings */}
            {activeEnding && (
              <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3.5 space-y-3 shadow-xs">
                <div className="flex items-center justify-between pb-1 border-b border-[var(--tf-border)]">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold">
                    <TypeformEndingIcon className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                    Ending Screen
                  </span>
                  {form.endings.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteEnding(activeEnding.id)}
                      className="text-xs text-rose-500 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  )}
                </div>

                <ToggleRow
                  label="Show confetti celebration"
                  checked={activeEnding.show_confetti}
                  onChange={(v) =>
                    onUpdateEnding(activeEnding.id, { show_confetti: v })
                  }
                />
                <ToggleRow
                  label="Default ending"
                  checked={activeEnding.is_default}
                  onChange={(v) =>
                    onUpdateEnding(activeEnding.id, { is_default: v })
                  }
                />
                <div className="space-y-1">
                  <label className="block text-xs text-[var(--tf-text-secondary)]">
                    Button text
                  </label>
                  <input
                    type="text"
                    value={activeEnding.button_text}
                    onChange={(e) =>
                      onUpdateEnding(activeEnding.id, {
                        button_text: e.target.value,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs text-[var(--tf-text-secondary)]">
                    Button redirect URL (optional)
                  </label>
                  <input
                    type="url"
                    value={activeEnding.button_url}
                    onChange={(e) =>
                      onUpdateEnding(activeEnding.id, {
                        button_url: e.target.value,
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                  />
                </div>
              </div>
            )}

            {/* Logic & Comments Quick Cards (matching Typeform right sidebar) */}
            <button
              type="button"
              onClick={() => onChangeRightTab("logic")}
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold hover:bg-[var(--tf-bg-elevated)] cursor-pointer shadow-xs"
            >
              <span>Logic</span>
              <Plus className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
            </button>

            <button
              type="button"
              onClick={() =>
                onShowComingSoon?.(
                  "Team Comments",
                  "Leave review comments on individual questions with teammates. Coming soon!"
                )
              }
              className="w-full rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold hover:bg-[var(--tf-bg-elevated)] cursor-pointer shadow-xs"
            >
              <span>Comments</span>
              <Gem className="w-3.5 h-3.5 text-[var(--tf-emerald)]" />
            </button>
          </>
        )}
      </div>
    </aside>
  );
}
