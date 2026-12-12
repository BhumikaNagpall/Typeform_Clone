"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  BellRing,
  Calculator,
  ChevronDown,
  DoorOpen,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Gem,
  GitBranch,
  LayoutGrid,
  Mail,
  Maximize2,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Users,
  Webhook,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { FormDetail, LogicRule } from "@/types/form";
import { api } from "@/lib/api";
import { useToast } from "@/components/layout/ToastProvider";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";
import { getQuestionMeta } from "./questionCatalog";
import { QuestionTypeIcon } from "./AddContentModal";
import { TypeformEndingIcon } from "@/components/layout/TypeformLogo";
import { LogicRuleEditor } from "./LogicRuleEditor";

interface WorkflowViewProps {
  form: FormDetail;
  onFormUpdated: (updated: FormDetail) => void;
}

export function WorkflowView({ form, onFormUpdated }: WorkflowViewProps) {
  const { showToast } = useToast();
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>(
    form.questions[0]?.id || ""
  );
  const [logicModalOpen, setLogicModalOpen] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [comingSoon, setComingSoon] = useState<{
    title: string;
    description: string;
  } | null>(null);

  const selectedQuestion =
    form.questions.find((q) => q.id === selectedQuestionId) ||
    form.questions[0] ||
    null;

  const handleCreateRule = async (payload: Omit<LogicRule, "id" | "form">) => {
    try {
      const created = await api.createLogicRule(form.id, payload);
      onFormUpdated({
        ...form,
        logic_rules: [...form.logic_rules, created],
      });
      showToast("Branching rule saved");
    } catch {
      showToast("Failed to save rule", "error");
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    try {
      await api.deleteLogicRule(form.id, ruleId);
      onFormUpdated({
        ...form,
        logic_rules: form.logic_rules.filter((r) => r.id !== ruleId),
      });
      showToast("Rule deleted");
    } catch {
      showToast("Failed to delete rule", "error");
    }
  };

  const getRuleTargetLabel = (rule: LogicRule) => {
    if (rule.target_type === "ending") {
      const idx = form.endings.findIndex((e) => e.id === rule.target_ending);
      const ending = form.endings[idx];
      return ending
        ? `Ending ${String.fromCharCode(65 + idx)}`
        : "Default Ending";
    }
    const idx = form.questions.findIndex((q) => q.id === rule.target_question);
    return idx >= 0 ? `Q${idx + 1}` : "Next";
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[var(--tf-bg-page)]">
      {/* Main Horizontal Node-Graph Canvas */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Sub-toolbar matching Typeform /logic screenshot */}
        <div className="h-12 border-b border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5 text-xs font-medium">
            <span className="text-[var(--tf-text-primary)] font-semibold border-b-2 border-[var(--tf-text-primary)] h-12 inline-flex items-center">
              Logic
            </span>
            {(["Scoring", "Tagging", "Outcome quiz"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() =>
                  setComingSoon({
                    title: `${tab} Workflow`,
                    description: `${tab} calculations are coming soon. Conditional branching Logic jumps are live right here and execute automatically in the respondent flow!`,
                  })
                }
                className="text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
              >
                {tab}
              </button>
            ))}

            <div className="h-4 w-px bg-[var(--tf-border)]" />

            <Link
              href={`/preview/${form.id}`}
              title="Preview flow"
              className="p-1.5 rounded hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            >
              <Play className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={() =>
                setComingSoon({
                  title: "Workflow Variables",
                  description:
                    "Define custom score/price variables across questions. Coming soon!",
                })
              }
              title="Variables"
              className="text-xs font-mono text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] px-1.5 py-0.5 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
            >
              (x)
            </button>
          </div>

          <span className="text-xs text-[var(--tf-text-secondary)] hidden sm:inline">
            Click any question node to add or edit branches
          </span>
        </div>

        {/* White Flowchart Stage with Pull Data In + Horizontal Connected Nodes */}
        <div className="flex-1 p-4 sm:p-6 overflow-auto bg-[var(--tf-bg-page)]">
          <div className="min-h-full rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-6 sm:p-10 flex flex-col justify-between relative overflow-auto">
            <div
              className="my-auto flex items-center gap-6 min-w-max transition-transform origin-left"
              style={{ transform: `scale(${zoom})` }}
            >
              {/* Left Dashed "Pull data in" Card */}
              <div className="w-52 shrink-0 rounded-2xl border border-dashed border-[var(--tf-border)] bg-[var(--tf-bg-page)]/60 p-4 space-y-2.5">
                <ArrowDownLeft className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                <p className="text-xs font-semibold">Pull data in</p>
                <p className="text-[11px] text-[var(--tf-text-secondary)] leading-relaxed">
                  Track sources, identify respondents, and personalize flow with
                  URL parameters.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setComingSoon({
                      title: "URL Hidden Fields",
                      description:
                        "Capture UTM parameters and hidden URL variables automatically on form start. Coming soon!",
                    })
                  }
                  className="w-7 h-7 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] flex items-center justify-center hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                  aria-label="Add URL parameter"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Welcome Screen Node */}
              {form.welcome_screen?.enabled && (
                <div className="flex items-center gap-3 shrink-0">
                  <div className="px-3 py-2.5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] shadow-xs flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-[#F3F4F6] text-[#374151] flex items-center justify-center">
                      <DoorOpen className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-medium max-w-[110px] truncate">
                      Welcome
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                </div>
              )}

              {/* Question Nodes */}
              {form.questions.map((q, idx) => {
                const meta = getQuestionMeta(q.type);
                const qRules = form.logic_rules.filter(
                  (r) => r.source_question === q.id
                );
                const isSelected = selectedQuestion?.id === q.id;

                return (
                  <div
                    key={q.id}
                    className="flex items-center gap-3 shrink-0 relative"
                  >
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedQuestionId(q.id);
                          setLogicModalOpen(true);
                        }}
                        title={q.title}
                        className={`px-3 py-2 rounded-xl border bg-[var(--tf-bg-surface)] shadow-xs flex items-center gap-2 transition cursor-pointer ${
                          isSelected
                            ? "border-[var(--tf-text-primary)] ring-2 ring-[var(--tf-text-primary)]/15"
                            : "border-[var(--tf-border)] hover:border-neutral-400"
                        }`}
                      >
                        <span
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold"
                          style={{
                            backgroundColor: meta.badgeBg,
                            color: meta.badgeText,
                          }}
                        >
                          <QuestionTypeIcon
                            type={q.type}
                            className="w-3.5 h-3.5"
                          />
                          <span>{idx + 1}</span>
                        </span>
                        <span className="text-xs font-medium max-w-[120px] truncate">
                          {q.title}
                        </span>
                      </button>

                      {/* Floating quick action pill under selected node (matching Typeform) */}
                      {isSelected && (
                        <div className="mt-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-md text-[11px]">
                          <Link
                            href={`/preview/${form.id}`}
                            className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]"
                            title="Preview"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setLogicModalOpen(true)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)] font-medium cursor-pointer"
                          >
                            <GitBranch className="w-3 h-3" />
                            {qRules.length} rule{qRules.length === 1 ? "" : "s"}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Branching Icon Badge + Connector */}
                    <div className="flex items-center gap-1.5">
                      <span
                        title={
                          qRules.length > 0
                            ? `${qRules.length} active branch(es)`
                            : "Linear next step"
                        }
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          qRules.length > 0
                            ? "bg-[#262627] text-white dark:bg-white dark:text-[#191919]"
                            : "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]"
                        }`}
                      >
                        <GitBranch className="w-3 h-3" />
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                    </div>
                  </div>
                );
              })}

              {/* Endings Stack */}
              <div className="flex flex-col gap-2 shrink-0">
                {form.endings.map((ending, idx) => (
                  <div
                    key={ending.id}
                    className="px-3 py-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] shadow-xs flex items-center gap-2"
                  >
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#E4E4E7] text-[#374151]">
                      <TypeformEndingIcon className="w-3.5 h-3.5" />
                      <span>{String.fromCharCode(65 + idx)}</span>
                    </span>
                    <span className="text-xs font-medium max-w-[140px] truncate">
                      {ending.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Rules Summary Strip for Selected Question */}
            {selectedQuestion && (
              <div className="mt-8 pt-4 border-t border-[var(--tf-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[var(--tf-text-secondary)]">
                    Selected:
                  </span>
                  <span className="font-medium">{selectedQuestion.title}</span>
                  {form.logic_rules
                    .filter((r) => r.source_question === selectedQuestion.id)
                    .map((r) => (
                      <span
                        key={r.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)] font-medium"
                      >
                        <span>
                          If {r.condition_operator}{" "}
                          {r.condition_operator !== "is_answered"
                            ? `"${String(r.condition_value ?? "")}"`
                            : ""}{" "}
                          → {getRuleTargetLabel(r)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(r.id)}
                          className="hover:text-rose-600 cursor-pointer"
                          aria-label="Delete rule"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                </div>

                {/* Zoom Toolbar matching bottom-right of Typeform Workflow */}
                <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)]">
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(1))))
                    }
                    className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    title="Zoom out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(1))))
                    }
                    className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    title="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    title="Reset zoom"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    title="Fit view"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Rule Editor & Typeform Actions Sidebar (matching media_1797064830413_a62b289a.jpg) */}
      <aside className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--tf-border)] bg-[var(--tf-bg-page)] p-3 overflow-y-auto space-y-3">
        {selectedQuestion && (
          <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 shadow-xs space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--tf-text-secondary)]">
              Branching Rules
            </h3>
            <p className="text-xs font-medium truncate">
              {selectedQuestion.title}
            </p>
            <LogicRuleEditor
              question={selectedQuestion}
              allQuestions={form.questions}
              endings={form.endings}
              rules={form.logic_rules}
              onCreateRule={handleCreateRule}
              onDeleteRule={handleDeleteRule}
            />
          </div>
        )}

        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 shadow-xs space-y-3">
          <p className="text-xs font-semibold">Actions</p>

          <div className="rounded-xl border border-[var(--tf-border)] p-3 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium">
              <LayoutGrid className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span>Connect</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setComingSoon({
                    title: "Google Sheets Sync",
                    description:
                      "Automatically append every new submission to a Google Sheet. Coming soon!",
                  })
                }
                className="p-2 rounded-lg border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                title="Google Sheets"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setComingSoon({
                    title: "Webhook Triggers",
                    description:
                      "Send signed JSON webhooks to your endpoints on submit. Coming soon!",
                  })
                }
                className="p-2 rounded-lg border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                title="Webhooks"
              >
                <Webhook className="w-4 h-4 text-sky-600" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setComingSoon({
                    title: "Email Notifications",
                    description:
                      "Send automated email alerts to your team when a submission arrives. Coming soon!",
                  })
                }
                className="p-2 rounded-lg border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                title="Email"
              >
                <Mail className="w-4 h-4 text-amber-600" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setComingSoon({
                title: "Completion Reminders",
                description:
                  "Automatically remind partial respondents to complete their form. Coming soon!",
              })
            }
            className="w-full rounded-xl border border-[var(--tf-border)] p-3 text-left space-y-1 hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="inline-flex items-center gap-2">
                <BellRing className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
                Completion reminder
              </span>
              <Gem className="w-3.5 h-3.5 text-[var(--tf-emerald)]" />
            </div>
            <p className="text-[11px] text-[var(--tf-text-secondary)]">
              Get more responses by reminding people to finish.
            </p>
            <span className="inline-flex p-1 rounded border border-[var(--tf-border)]">
              <Settings className="w-3 h-3" />
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setComingSoon({
                title: "Sync to Contacts",
                description:
                  "Map form email answers automatically into Workspace Contacts. You can also sync contacts anytime from Workspace → Contacts!",
              })
            }
            className="w-full rounded-xl border border-[var(--tf-border)] p-3 flex items-center justify-between text-xs font-medium hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              Contacts
            </span>
            <Plus className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
          </button>
        </div>
      </aside>

      <ComingSoonModal
        open={Boolean(comingSoon)}
        title={comingSoon?.title || ""}
        description={comingSoon?.description || ""}
        onClose={() => setComingSoon(null)}
      />

      {/* Typeform Logic Modal (opens when clicking a question node, matching media_1797065013747_2ef79835.jpg) */}
      {logicModalOpen && selectedQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4"
          onClick={() => setLogicModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[78vh] rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[var(--tf-border)] flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">Logic</h2>
                <p className="text-xs text-[var(--tf-text-secondary)]">
                  Set rules to control how respondents view or progress through
                  your form.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLogicModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body: Left Question List + Right Accordions */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
              <div className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-[var(--tf-border)] p-3 overflow-y-auto space-y-1">
                {form.questions.map((q, idx) => {
                  const meta = getQuestionMeta(q.type);
                  const active = q.id === selectedQuestion.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setSelectedQuestionId(q.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition cursor-pointer ${
                        active
                          ? "bg-[var(--tf-bg-elevated)] font-medium"
                          : "hover:bg-[var(--tf-bg-elevated)]/60"
                      }`}
                    >
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-semibold shrink-0"
                        style={{
                          backgroundColor: meta.badgeBg,
                          color: meta.badgeText,
                        }}
                      >
                        <QuestionTypeIcon type={q.type} className="w-3 h-3" />
                        <span>{idx + 1}</span>
                      </span>
                      <span className="truncate">{q.title}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 p-6 overflow-y-auto space-y-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold"
                    style={{
                      backgroundColor: getQuestionMeta(selectedQuestion.type)
                        .badgeBg,
                      color: getQuestionMeta(selectedQuestion.type).badgeText,
                    }}
                  >
                    <QuestionTypeIcon
                      type={selectedQuestion.type}
                      className="w-3.5 h-3.5"
                    />
                    <span>
                      {form.questions.findIndex(
                        (q) => q.id === selectedQuestion.id
                      ) + 1}
                    </span>
                  </span>
                  <h3 className="text-sm font-semibold">
                    {selectedQuestion.title}
                  </h3>
                </div>

                {/* Question display (Coming Soon) */}
                <button
                  type="button"
                  onClick={() =>
                    setComingSoon({
                      title: "Question Display Conditions",
                      description:
                        "Hide or show blocks conditionally before rendering. Conditional Branching below is live today!",
                    })
                  }
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-page)] text-xs font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                    <span>Question display</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]">
                      Soon
                    </span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                </button>

                {/* Branching (Live Rule Editor) */}
                <div className="rounded-xl border border-[var(--tf-border)] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-[var(--tf-ai-accent)]" />
                      <span>Branching</span>
                    </span>
                    <ChevronDown className="w-4 h-4 text-[var(--tf-text-secondary)] rotate-180" />
                  </div>
                  <LogicRuleEditor
                    question={selectedQuestion}
                    allQuestions={form.questions}
                    endings={form.endings}
                    rules={form.logic_rules}
                    onCreateRule={handleCreateRule}
                    onDeleteRule={handleDeleteRule}
                  />
                </div>

                {/* Calculations (Coming Soon) */}
                <button
                  type="button"
                  onClick={() =>
                    setComingSoon({
                      title: "Score & Price Calculations",
                      description:
                        "Perform arithmetic operations on quiz scores and variables. Coming soon!",
                    })
                  }
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-page)] text-xs font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                    <span>Calculations</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]">
                      Soon
                    </span>
                  </span>
                  <ChevronDown className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-[var(--tf-border)] flex items-center justify-between">
              <button
                type="button"
                onClick={async () => {
                  const qRules = form.logic_rules.filter(
                    (r) => r.source_question === selectedQuestion.id
                  );
                  for (const r of qRules) {
                    await handleDeleteRule(r.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete rules for this question</span>
              </button>
              <button
                type="button"
                onClick={() => setLogicModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
