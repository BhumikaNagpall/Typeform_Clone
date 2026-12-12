"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Mic, Send, Sparkles, X } from "lucide-react";
import {
  EndingScreen,
  FormDetail,
  FormSettingsConfig,
  LogicRule,
  Question,
  QuestionType,
  ThemeConfig,
  ThemePreset,
  WelcomeScreenConfig,
} from "@/types/form";
import { api } from "@/lib/api";
import { useToast } from "@/components/layout/ToastProvider";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";
import { getQuestionMeta } from "./questionCatalog";
import { AddContentModal } from "./AddContentModal";
import {
  QuestionOutlineSidebar,
  SelectedNode,
} from "./QuestionOutlineSidebar";
import { BuilderStagePreview } from "./BuilderStagePreview";
import { QuestionSettingsPanel } from "./QuestionSettingsPanel";

interface BuilderContentViewProps {
  form: FormDetail;
  presets: ThemePreset[];
  onFormUpdated: (updated: FormDetail) => void;
  onOpenWorkflow: () => void;
}

export function BuilderContentView({
  form,
  presets,
  onFormUpdated,
  onOpenWorkflow,
}: BuilderContentViewProps) {
  const { showToast } = useToast();
  const [selected, setSelected] = useState<SelectedNode>(() =>
    form.questions[0]
      ? { kind: "question", id: form.questions[0].id }
      : { kind: "welcome" }
  );
  const [rightTab, setRightTab] = useState<"question" | "design" | "logic">(
    "question"
  );
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [questionMediaMode, setQuestionMediaMode] = useState<"text" | "video">("text");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [comingSoonInfo, setComingSoonInfo] = useState<{
    title: string;
    description: string;
    badge?: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiSummary, setAiSummary] = useState<{
    prompt: string;
    title: string;
    questionCount: number;
  } | null>(null);
  const [aiChatInput, setAiChatInput] = useState("");

  useEffect(() => {
    const key = `tf_ai_created_${form.id}`;
    const raw =
      typeof window !== "undefined" ? sessionStorage.getItem(key) : null;
    if (!raw) return;
    const t = setTimeout(() => {
      try {
        setAiSummary(JSON.parse(raw));
      } catch {
        // Ignore malformed storage
      }
    }, 0);
    return () => clearTimeout(t);
  }, [form.id]);

  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const scheduleSave = (key: string, fn: () => Promise<void>) => {
    if (timersRef.current[key]) clearTimeout(timersRef.current[key]);
    setSaving(true);
    timersRef.current[key] = setTimeout(async () => {
      try {
        await fn();
      } catch {
        showToast("Failed to save changes", "error");
      } finally {
        setSaving(false);
      }
    }, 450);
  };

  const handleUpdateWelcome = (patch: Partial<WelcomeScreenConfig>) => {
    const nextWelcome = { ...form.welcome_screen, ...patch };
    onFormUpdated({ ...form, welcome_screen: nextWelcome });
    scheduleSave("welcome", async () => {
      await api.updateForm(form.id, { welcome_screen: nextWelcome });
    });
  };

  const handleUpdateFormSettings = (patch: Partial<FormSettingsConfig>) => {
    const nextSettings = { ...form.settings, ...patch };
    onFormUpdated({ ...form, settings: nextSettings });
    scheduleSave("settings", async () => {
      await api.updateForm(form.id, { settings: nextSettings });
    });
  };

  const handleUpdateTheme = (patch: Partial<ThemeConfig>) => {
    const nextTheme = { ...form.theme, ...patch, name: patch.name || "Custom" };
    onFormUpdated({ ...form, theme: nextTheme });
    scheduleSave("theme", async () => {
      await api.updateForm(form.id, { theme: nextTheme });
    });
  };

  const handleApplyPreset = async (preset: ThemePreset) => {
    onFormUpdated({
      ...form,
      theme: preset.config,
      theme_preset: preset.id,
    });
    setSaving(true);
    try {
      const updated = await api.updateForm(form.id, {
        theme: preset.config,
        theme_preset: preset.id,
      });
      onFormUpdated(updated);
      showToast(`Applied "${preset.name}" theme`);
    } catch {
      showToast("Failed to apply theme preset", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestion = async (type: QuestionType) => {
    const meta = getQuestionMeta(type);
    try {
      const created = await api.createQuestion(form.id, {
        type,
        title: meta.defaultTitle,
      });
      onFormUpdated({
        ...form,
        questions: [...form.questions, created],
      });
      setSelected({ kind: "question", id: created.id });
      setRightTab("question");
      showToast(`Added ${meta.label} question`);
    } catch {
      showToast("Failed to add question", "error");
    }
  };

  const handleUpdateQuestion = (id: string, patch: Partial<Question>) => {
    const nextQuestions = form.questions.map((q) =>
      q.id === id ? { ...q, ...patch } : q
    );
    onFormUpdated({ ...form, questions: nextQuestions });
    scheduleSave(`q-${id}`, async () => {
      await api.updateQuestion(form.id, id, patch);
    });
  };

  const handleDuplicateQuestion = async (id: string) => {
    try {
      await api.duplicateQuestion(form.id, id);
      const refreshed = await api.getForm(form.id);
      onFormUpdated(refreshed);
      showToast("Question duplicated");
    } catch {
      showToast("Failed to duplicate question", "error");
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (form.questions.length <= 1) {
      showToast("A form needs at least one question", "info");
      return;
    }
    try {
      await api.deleteQuestion(form.id, id);
      const remaining = form.questions.filter((q) => q.id !== id);
      onFormUpdated({ ...form, questions: remaining });
      if (selected.kind === "question" && selected.id === id) {
        setSelected(
          remaining[0]
            ? { kind: "question", id: remaining[0].id }
            : { kind: "welcome" }
        );
      }
      showToast("Question deleted");
    } catch {
      showToast("Failed to delete question", "error");
    }
  };

  const handleReorderQuestions = async (newIds: string[]) => {
    const map = new Map(form.questions.map((q) => [q.id, q]));
    const reordered = newIds
      .map((id, idx) => {
        const q = map.get(id);
        return q ? { ...q, order: idx } : null;
      })
      .filter((x): x is Question => Boolean(x));

    onFormUpdated({ ...form, questions: reordered });
    try {
      const serverQuestions = await api.reorderQuestions(form.id, newIds);
      onFormUpdated({ ...form, questions: serverQuestions });
    } catch {
      showToast("Failed to save question order", "error");
    }
  };

  const handleAddEnding = async () => {
    try {
      const created = await api.createEnding(form.id, {
        title: "Thanks for your feedback!",
        description: "We appreciate your time.",
      });
      onFormUpdated({
        ...form,
        endings: [...form.endings, created],
      });
      setSelected({ kind: "ending", id: created.id });
      setRightTab("question");
      showToast("Added ending screen");
    } catch {
      showToast("Failed to add ending screen", "error");
    }
  };

  const handleUpdateEnding = (id: string, patch: Partial<EndingScreen>) => {
    const nextEndings = form.endings.map((e) =>
      e.id === id ? { ...e, ...patch } : e
    );
    onFormUpdated({ ...form, endings: nextEndings });
    scheduleSave(`e-${id}`, async () => {
      await api.updateEnding(form.id, id, patch);
    });
  };

  const handleDeleteEnding = async (id: string) => {
    if (form.endings.length <= 1) {
      showToast("Forms must keep at least one ending screen", "info");
      return;
    }
    try {
      await api.deleteEnding(form.id, id);
      const remaining = form.endings.filter((e) => e.id !== id);
      onFormUpdated({ ...form, endings: remaining });
      if (remaining[0]) {
        setSelected({ kind: "ending", id: remaining[0].id });
      }
      showToast("Ending screen deleted");
    } catch {
      showToast("Failed to delete ending screen", "error");
    }
  };

  const handleCreateRule = async (payload: Omit<LogicRule, "id" | "form">) => {
    try {
      const created = await api.createLogicRule(form.id, payload);
      onFormUpdated({
        ...form,
        logic_rules: [...form.logic_rules, created],
      });
      showToast("Logic rule added");
    } catch {
      showToast("Failed to create logic rule", "error");
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      await api.deleteLogicRule(form.id, ruleId);
      onFormUpdated({
        ...form,
        logic_rules: form.logic_rules.filter((r) => r.id !== ruleId),
      });
      showToast("Logic rule removed");
    } catch {
      showToast("Failed to delete logic rule", "error");
    }
  };

  const runAiQuestionPrompt = (promptText: string) => {
    const lower = promptText.toLowerCase();
    const detectedType: QuestionType = lower.includes("rating")
      ? "rating"
      : lower.includes("email")
      ? "email"
      : lower.includes("choice")
      ? "multiple_choice"
      : lower.includes("yes")
      ? "yes_no"
      : "short_text";
    api
      .createQuestion(form.id, {
        type: detectedType,
        title: promptText,
      })
      .then((created) => {
        onFormUpdated({
          ...form,
          questions: [...form.questions, created],
        });
        setSelected({ kind: "question", id: created.id });
        showToast(`Added "${promptText}"`);
      })
      .catch(() => showToast("Could not add question", "error"));
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      {/* Left Typeform AI Summary Panel (shown after AI creation, matching Image 2) */}
      {aiSummary && (
        <aside className="hidden lg:flex w-64 xl:w-72 shrink-0 flex-col justify-between border-r border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3.5 gap-3 overflow-y-auto">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
                <span>Typeform AI</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem(`tf_ai_created_${form.id}`);
                  setAiSummary(null);
                }}
                title="Close Typeform AI panel"
                className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F7F7F8] dark:bg-[var(--tf-bg-elevated)] p-3 text-xs leading-relaxed text-[var(--tf-text-primary)]">
              {aiSummary.prompt}
            </div>

            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--tf-text-secondary)] px-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
              <span>Completed 12 steps</span>
            </div>

            <div className="rounded-xl bg-[#F4EEFA] dark:bg-purple-950/30 border border-[#E5DAF5] dark:border-purple-800/50 p-3.5 text-xs space-y-2.5">
              <p className="font-medium text-[var(--tf-text-primary)] leading-snug">
                Your {form.title} form is ready as a draft.
              </p>
              <div className="space-y-1.5 text-[var(--tf-text-secondary)]">
                <p className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[var(--tf-ai-accent)] shrink-0 mt-0.5" />
                  <span>
                    Added {form.questions.length} organized questions tailored
                    to your prompt.
                  </span>
                </p>
                <p className="flex items-start gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[var(--tf-ai-accent)] shrink-0 mt-0.5" />
                  <span>Added welcome and thank you screens.</span>
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!aiChatInput.trim()) return;
              runAiQuestionPrompt(aiChatInput.trim());
              setAiChatInput("");
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-purple-300/70 bg-[var(--tf-bg-surface)]"
          >
            <Mic className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] shrink-0" />
            <input
              type="text"
              value={aiChatInput}
              onChange={(e) => setAiChatInput(e.target.value)}
              placeholder="Ask Typeform AI"
              className="flex-1 bg-transparent text-xs outline-none min-w-0"
            />
            <button
              type="submit"
              className="text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
              aria-label="Send Typeform AI message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </aside>
      )}

      <QuestionOutlineSidebar
        questions={form.questions}
        endings={form.endings}
        selected={selected}
        onSelect={(node) => {
          setSelected(node);
          if (rightTab === "logic" && node.kind !== "question") {
            setRightTab("question");
          }
        }}
        onReorderQuestions={handleReorderQuestions}
        onDuplicateQuestion={handleDuplicateQuestion}
        onDeleteQuestion={handleDeleteQuestion}
        onOpenAddModal={() => setAddModalOpen(true)}
        onAddEnding={handleAddEnding}
        onOpenWorkflow={onOpenWorkflow}
        onAiPrompt={aiSummary ? undefined : runAiQuestionPrompt}
      />

      <BuilderStagePreview
        form={form}
        selected={selected}
        viewport={viewport}
        saving={saving}
        rightPanelOpen={rightPanelOpen}
        questionMediaMode={questionMediaMode}
        onToggleRightPanel={() => setRightPanelOpen((v) => !v)}
        onChangeViewport={setViewport}
        onOpenAddModal={() => setAddModalOpen(true)}
        onOpenDesignTab={() => {
          setRightPanelOpen(true);
          setRightTab((prev) => (prev === "design" ? "question" : "design"));
        }}
        onOpenAddVideo={() =>
          setComingSoonInfo({
            badge: "Pro Feature — Coming Soon",
            title: "Add Video Prompt",
            description:
              "Record or upload video prompts directly inside questions with auto-captions and delayed interaction timers. Coming soon in Pro!",
          })
        }
        onUpdateWelcome={handleUpdateWelcome}
        onUpdateFormSettings={handleUpdateFormSettings}
        onUpdateQuestion={handleUpdateQuestion}
        onUpdateEnding={handleUpdateEnding}
      />

      {rightPanelOpen && (
        <QuestionSettingsPanel
          form={form}
          selected={selected}
          activeRightTab={rightTab}
          questionMediaMode={questionMediaMode}
          presets={presets}
          onChangeRightTab={setRightTab}
          onChangeQuestionMediaMode={setQuestionMediaMode}
          onUpdateWelcome={handleUpdateWelcome}
          onUpdateQuestion={handleUpdateQuestion}
          onUpdateEnding={handleUpdateEnding}
          onDeleteEnding={handleDeleteEnding}
          onApplyPreset={handleApplyPreset}
          onUpdateTheme={handleUpdateTheme}
          onCreateRule={handleCreateRule}
          onDeleteRule={handleDeleteRule}
          onShowComingSoon={(title, description) =>
            setComingSoonInfo({ title, description })
          }
        />
      )}

      <AddContentModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAddQuestion={handleAddQuestion}
        onSelectWelcome={() => {
          handleUpdateWelcome({ enabled: true });
          setSelected({ kind: "welcome" });
          setRightTab("question");
        }}
        onAddEnding={handleAddEnding}
        onShowPaymentComingSoon={() =>
          setComingSoonInfo({
            badge: "Pro Integration — Coming Soon",
            title: "Stripe Payment Question",
            description:
              "Native Stripe checkout blocks for collecting one-time payments or subscriptions directly inside Typeform are coming soon! All other 9 question types—including File Upload—are live today.",
          })
        }
      />

      <ComingSoonModal
        open={Boolean(comingSoonInfo)}
        badge={comingSoonInfo?.badge}
        title={comingSoonInfo?.title || ""}
        description={comingSoonInfo?.description || ""}
        onClose={() => setComingSoonInfo(null)}
      />
    </div>
  );
}
