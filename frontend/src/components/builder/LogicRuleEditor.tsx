"use client";

import React, { useState } from "react";
import { GitBranch, Plus, Trash2 } from "lucide-react";
import {
  EndingScreen,
  LogicOperator,
  LogicRule,
  LogicTargetType,
  Question,
} from "@/types/form";

interface LogicRuleEditorProps {
  question: Question;
  allQuestions: Question[];
  endings: EndingScreen[];
  rules: LogicRule[];
  onCreateRule: (payload: Omit<LogicRule, "id" | "form">) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
}

const OPERATORS: Array<{ value: LogicOperator; label: string }> = [
  { value: "equals", label: "is equal to" },
  { value: "not_equals", label: "is not equal to" },
  { value: "contains", label: "contains" },
  { value: "gt", label: "is greater than" },
  { value: "lt", label: "is less than" },
  { value: "is_answered", label: "is answered" },
];

export function LogicRuleEditor({
  question,
  allQuestions,
  endings,
  rules,
  onCreateRule,
  onDeleteRule,
}: LogicRuleEditorProps) {
  const questionRules = rules.filter((r) => r.source_question === question.id);
  const targetQuestions = allQuestions.filter((q) => q.id !== question.id);

  const [operator, setOperator] = useState<LogicOperator>("equals");
  const [condValue, setCondValue] = useState("");
  const [targetType, setTargetType] = useState<LogicTargetType>(
    targetQuestions.length > 0 ? "question" : "ending"
  );
  const [targetId, setTargetId] = useState<string>(
    targetQuestions[0]?.id || endings[0]?.id || ""
  );
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetId) return;
    setSaving(true);
    try {
      await onCreateRule({
        source_question: question.id,
        condition_operator: operator,
        condition_value: operator === "is_answered" ? null : condValue,
        target_type: targetType,
        target_question: targetType === "question" ? targetId : null,
        target_ending: targetType === "ending" ? targetId : null,
        priority: questionRules.length,
      });
      setCondValue("");
    } finally {
      setSaving(false);
    }
  };

  const describeTarget = (rule: LogicRule) => {
    if (rule.target_type === "ending") {
      const idx = endings.findIndex((e) => e.id === rule.target_ending);
      const end = endings[idx];
      return end
        ? `Ending ${String.fromCharCode(65 + idx)}: ${end.title}`
        : "Default Ending";
    }
    const qIdx = allQuestions.findIndex((q) => q.id === rule.target_question);
    const q = allQuestions[qIdx];
    return q ? `Q${qIdx + 1}: ${q.title}` : "Next Question";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-[var(--tf-text-secondary)]">
        <GitBranch className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
        <span>Branch respondents dynamically from this question.</span>
      </div>

      {/* Existing rules */}
      {questionRules.length === 0 ? (
        <p className="text-xs text-[var(--tf-text-secondary)] italic">
          No logic rules yet. Respondents proceed to the next question by
          default.
        </p>
      ) : (
        <div className="space-y-2">
          {questionRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] p-2.5 text-xs space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium leading-snug">
                  If{" "}
                  <span className="text-[var(--tf-ai-accent)]">
                    {
                      OPERATORS.find((o) => o.value === rule.condition_operator)
                        ?.label
                    }
                  </span>{" "}
                  {rule.condition_operator !== "is_answered" && (
                    <span className="px-1.5 py-0.5 rounded bg-[var(--tf-bg-elevated)] font-mono">
                      {String(rule.condition_value ?? "")}
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => onDeleteRule(rule.id)}
                  className="text-rose-500 hover:text-rose-600 cursor-pointer shrink-0"
                  aria-label="Delete rule"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[var(--tf-text-secondary)] truncate">
                → Jump to <strong className="text-[var(--tf-text-primary)]">{describeTarget(rule)}</strong>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* New rule form */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] p-3 space-y-2.5 text-xs"
      >
        <p className="font-semibold">Add branching rule</p>

        <div>
          <label className="block text-[11px] text-[var(--tf-text-secondary)] mb-1">
            When answer
          </label>
          <select
            value={operator}
            onChange={(e) => setOperator(e.target.value as LogicOperator)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] outline-none"
          >
            {OPERATORS.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </div>

        {operator !== "is_answered" && (
          <div>
            <label className="block text-[11px] text-[var(--tf-text-secondary)] mb-1">
              Value
            </label>
            {question.type === "multiple_choice" ||
            question.type === "dropdown" ? (
              <select
                value={condValue}
                onChange={(e) => setCondValue(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] outline-none"
              >
                <option value="">Select choice...</option>
                {(question.settings.choices || []).map((c) => (
                  <option key={c.id} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            ) : question.type === "yes_no" ? (
              <select
                value={condValue}
                onChange={(e) => setCondValue(e.target.value)}
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] outline-none"
              >
                <option value="">Select...</option>
                <option value="yes">{question.settings.yes_label || "Yes"}</option>
                <option value="no">{question.settings.no_label || "No"}</option>
              </select>
            ) : (
              <input
                type="text"
                value={condValue}
                onChange={(e) => setCondValue(e.target.value)}
                placeholder="e.g., 3 or Enterprise"
                required
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] outline-none"
              />
            )}
          </div>
        )}

        <div>
          <label className="block text-[11px] text-[var(--tf-text-secondary)] mb-1">
            Then jump to
          </label>
          <div className="grid grid-cols-2 gap-1.5 mb-1.5">
            <button
              type="button"
              disabled={targetQuestions.length === 0}
              onClick={() => {
                setTargetType("question");
                setTargetId(targetQuestions[0]?.id || "");
              }}
              className={`py-1 rounded border cursor-pointer disabled:opacity-40 ${
                targetType === "question"
                  ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] font-semibold"
                  : "border-[var(--tf-border)]"
              }`}
            >
              Question
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetType("ending");
                setTargetId(endings[0]?.id || "");
              }}
              className={`py-1 rounded border cursor-pointer ${
                targetType === "ending"
                  ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)] font-semibold"
                  : "border-[var(--tf-border)]"
              }`}
            >
              Ending
            </button>
          </div>

          <select
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            required
            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] outline-none"
          >
            {targetType === "question"
              ? targetQuestions.map((q) => {
                  const idx = allQuestions.findIndex((x) => x.id === q.id);
                  return (
                    <option key={q.id} value={q.id}>
                      Q{idx + 1}: {q.title}
                    </option>
                  );
                })
              : endings.map((e, idx) => (
                  <option key={e.id} value={e.id}>
                    Ending {String.fromCharCode(65 + idx)}: {e.title}
                  </option>
                ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={saving || !targetId}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{saving ? "Adding..." : "Add logic rule"}</span>
        </button>
      </form>
    </div>
  );
}
