import { EndingScreen, LogicRule, Question } from "@/types/form";
import { AnswerValue } from "@/types/response";

export function isAnswered(value: AnswerValue | undefined): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

function normalizeBoolText(val: unknown): string {
  if (typeof val === "boolean") return val ? "yes" : "no";
  const s = String(val ?? "").trim().toLowerCase();
  if (s === "true" || s === "yes" || s === "y") return "yes";
  if (s === "false" || s === "no" || s === "n") return "no";
  return s;
}

export function evaluateRule(
  rule: LogicRule,
  answerValue: AnswerValue | undefined
): boolean {
  const op = rule.condition_operator;
  const expected = rule.condition_value;

  if (op === "is_answered") {
    return isAnswered(answerValue);
  }

  if (!isAnswered(answerValue)) {
    return false;
  }

  if (op === "equals" || op === "not_equals") {
    let matched = false;
    if (Array.isArray(answerValue)) {
      const targetStr = String(expected ?? "").trim().toLowerCase();
      matched = answerValue.some(
        (item) => String(item).trim().toLowerCase() === targetStr
      );
    } else if (typeof answerValue === "boolean") {
      matched = normalizeBoolText(answerValue) === normalizeBoolText(expected);
    } else {
      const aNum = Number(answerValue);
      const eNum = Number(expected);
      if (
        !Number.isNaN(aNum) &&
        !Number.isNaN(eNum) &&
        String(expected ?? "").trim() !== ""
      ) {
        matched = aNum === eNum;
      } else {
        matched =
          String(answerValue).trim().toLowerCase() ===
          String(expected ?? "").trim().toLowerCase();
      }
    }
    return op === "equals" ? matched : !matched;
  }

  if (op === "contains") {
    const needle = String(expected ?? "").trim().toLowerCase();
    if (!needle) return false;
    if (Array.isArray(answerValue)) {
      return answerValue.some((item) =>
        String(item).toLowerCase().includes(needle)
      );
    }
    return String(answerValue).toLowerCase().includes(needle);
  }

  if (op === "gt" || op === "lt") {
    const aNum = Number(answerValue);
    const eNum = Number(expected);
    if (Number.isNaN(aNum) || Number.isNaN(eNum)) return false;
    return op === "gt" ? aNum > eNum : aNum < eNum;
  }

  return false;
}

export type NextStepResult =
  | { type: "question"; questionId: string }
  | { type: "ending"; endingId: string };

export function resolveNextStep(params: {
  currentQuestionId: string;
  answerValue: AnswerValue | undefined;
  questions: Question[];
  endings: EndingScreen[];
  logicRules: LogicRule[];
  visitedCount?: number;
}): NextStepResult {
  const {
    currentQuestionId,
    answerValue,
    questions,
    endings,
    logicRules,
    visitedCount = 0,
  } = params;

  const defaultEnding =
    endings.find((e) => e.is_default) || endings[0];

  // Loop protection
  if (visitedCount > Math.max(questions.length * 2, 10) && defaultEnding) {
    return { type: "ending", endingId: defaultEnding.id };
  }

  const orderedRules = logicRules
    .filter((r) => r.source_question === currentQuestionId)
    .sort((a, b) => a.priority - b.priority);

  for (const rule of orderedRules) {
    if (evaluateRule(rule, answerValue)) {
      if (rule.target_type === "ending") {
        const targetEnding =
          endings.find((e) => e.id === rule.target_ending) || defaultEnding;
        if (targetEnding) {
          return { type: "ending", endingId: targetEnding.id };
        }
      }
      if (rule.target_type === "question" && rule.target_question) {
        const exists = questions.some((q) => q.id === rule.target_question);
        if (exists && rule.target_question !== currentQuestionId) {
          return { type: "question", questionId: rule.target_question };
        }
      }
    }
  }

  const currentIdx = questions.findIndex((q) => q.id === currentQuestionId);
  if (currentIdx >= 0 && currentIdx + 1 < questions.length) {
    return { type: "question", questionId: questions[currentIdx + 1].id };
  }

  return {
    type: "ending",
    endingId: defaultEnding?.id || "",
  };
}
