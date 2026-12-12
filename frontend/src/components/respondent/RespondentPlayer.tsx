"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EndingScreen, PublicFormDetail, Question } from "@/types/form";
import { AnswerValue } from "@/types/response";
import { API_BASE_URL, ApiError, api } from "@/lib/api";
import { isAnswered, resolveNextStep } from "@/lib/logic";
import { getThemeCanvasStyle } from "@/lib/theme-utils";
import { TypeformLogo } from "@/components/layout/TypeformLogo";
import { ProgressBar } from "./ProgressBar";
import { WelcomeSlide } from "./WelcomeSlide";
import { QuestionSlide } from "./QuestionSlide";
import { EndingSlide } from "./EndingSlide";
import { BottomNavControls } from "./BottomNavControls";

interface RespondentPlayerProps {
  form: PublicFormDetail;
  isPreview?: boolean;
  embedded?: boolean;
  constrainedFrame?: "desktop" | "mobile";
}

type StageView =
  | { kind: "welcome" }
  | { kind: "question"; questionId: string }
  | { kind: "ending"; ending: EndingScreen };

function detectDevice(): "desktop" | "mobile" | "tablet" {
  if (typeof window === "undefined") return "desktop";
  const w = window.innerWidth;
  if (w < 640) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

function validateClientAnswer(
  question: Question,
  value: AnswerValue | undefined
): string | null {
  if (question.required && !isAnswered(value)) {
    return "Please fill this in — this question is required.";
  }

  if (!isAnswered(value)) return null;

  if (question.type === "email") {
    const emailStr = String(value).trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
    if (!ok) return "Hmm... that email doesn't look right.";
  }

  if (question.type === "number") {
    const num = Number(value);
    if (Number.isNaN(num)) return "Please enter a valid number.";
    if (
      question.settings.min !== null &&
      question.settings.min !== undefined &&
      num < question.settings.min
    ) {
      return `Please enter a number of at least ${question.settings.min}.`;
    }
    if (
      question.settings.max !== null &&
      question.settings.max !== undefined &&
      num > question.settings.max
    ) {
      return `Please enter a number no greater than ${question.settings.max}.`;
    }
  }

  return null;
}

export function RespondentPlayer({
  form,
  isPreview = false,
  embedded = false,
  constrainedFrame,
}: RespondentPlayerProps) {
  const [splashDone, setSplashDone] = useState(false);
  const [stage, setStage] = useState<StageView>(() => {
    if (form.welcome_screen?.enabled) {
      return { kind: "welcome" };
    }
    if (form.questions.length > 0) {
      return { kind: "question", questionId: form.questions[0].id };
    }
    return {
      kind: "ending",
      ending: form.endings[0],
    };
  });

  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [historyStack, setHistoryStack] = useState<string[]>(() =>
    !form.welcome_screen?.enabled && form.questions[0]
      ? [form.questions[0].id]
      : []
  );
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const sessionTokenRef = useRef<string | null>(null);
  const startedAtMsRef = useRef<number>(0);
  const answersRef = useRef(answers);
  const historyRef = useRef(historyStack);
  const stageRef = useRef(stage);

  useEffect(() => {
    if (startedAtMsRef.current === 0) {
      startedAtMsRef.current = Date.now();
    }
    answersRef.current = answers;
    historyRef.current = historyStack;
    stageRef.current = stage;
  });

  // Brief Typeform splash loader
  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), 280);
    return () => clearTimeout(t);
  }, []);

  // Initialize FormSession on mount
  useEffect(() => {
    let active = true;
    async function initSession() {
      if (isPreview && form.status !== "published") return;
      try {
        const res = await api.createSession(form.slug, {
          is_preview: isPreview,
          device_type: detectDevice(),
        });
        if (active) {
          sessionTokenRef.current = res.session_token;
        }
      } catch {
        // Session tracking failures shouldn't block filling the form
      }
    }
    initSession();
    return () => {
      active = false;
    };
  }, [form.slug, form.status, isPreview]);

  const syncSessionProgress = useCallback(
    (
      nextVisited: string[],
      nextAnswers: Record<string, AnswerValue>,
      lastQuestionId: string | null,
      hasStarted: boolean
    ) => {
      const token = sessionTokenRef.current;
      if (!token) return;
      const duration = Math.max(
        1,
        Math.round((Date.now() - startedAtMsRef.current) / 1000)
      );
      api
        .updateSession(form.slug, token, {
          has_started: hasStarted,
          last_question_id: lastQuestionId,
          visited_question_ids: nextVisited,
          partial_answers: nextAnswers,
          duration_seconds: duration,
          device_type: detectDevice(),
        })
        .catch(() => {});
    },
    [form.slug]
  );

  // Best-effort partial-response flush on pagehide
  useEffect(() => {
    const handleUnload = () => {
      const token = sessionTokenRef.current;
      if (!token || stageRef.current.kind === "ending") return;
      const duration = Math.max(
        1,
        Math.round((Date.now() - startedAtMsRef.current) / 1000)
      );
      const lastQ =
        stageRef.current.kind === "question"
          ? stageRef.current.questionId
          : null;
      const payload = JSON.stringify({
        has_started: historyRef.current.length > 0,
        last_question_id: lastQ,
        visited_question_ids: historyRef.current,
        partial_answers: answersRef.current,
        duration_seconds: duration,
      });
      fetch(
        `${API_BASE_URL}/public/forms/${form.slug}/sessions/${token}/`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }
      ).catch(() => {});
    };

    window.addEventListener("pagehide", handleUnload);
    return () => window.removeEventListener("pagehide", handleUnload);
  }, [form.slug]);

  const currentQuestion = useMemo(() => {
    if (stage.kind !== "question") return null;
    return form.questions.find((q) => q.id === stage.questionId) || null;
  }, [stage, form.questions]);

  const currentQuestionIndex = useMemo(() => {
    if (!currentQuestion) return -1;
    return form.questions.findIndex((q) => q.id === currentQuestion.id);
  }, [currentQuestion, form.questions]);

  const isNextEnding = useMemo(() => {
    if (!currentQuestion) return false;
    const next = resolveNextStep({
      currentQuestionId: currentQuestion.id,
      answerValue: answers[currentQuestion.id],
      questions: form.questions,
      endings: form.endings,
      logicRules: form.logic_rules,
      visitedCount: historyStack.length,
    });
    return next.type === "ending";
  }, [currentQuestion, answers, form.questions, form.endings, form.logic_rules, historyStack.length]);

  const progressPercent = useMemo(() => {
    if (stage.kind === "welcome") return 0;
    if (stage.kind === "ending") return 100;
    if (form.questions.length === 0) return 100;
    return ((currentQuestionIndex + 1) / form.questions.length) * 100;
  }, [stage.kind, currentQuestionIndex, form.questions.length]);

  const handleStart = useCallback(() => {
    setDirection("forward");
    setFieldError(null);
    startedAtMsRef.current = Date.now();
    if (form.questions.length > 0) {
      const firstId = form.questions[0].id;
      setHistoryStack([firstId]);
      setStage({ kind: "question", questionId: firstId });
      syncSessionProgress([firstId], answersRef.current, firstId, true);
    } else if (form.endings[0]) {
      setStage({ kind: "ending", ending: form.endings[0] });
    }
  }, [form.questions, form.endings, syncSessionProgress]);

  const submitAll = useCallback(
    async (finalEndingId: string, finalVisited: string[], finalAnswers: Record<string, AnswerValue>) => {
      setSubmitting(true);
      setFieldError(null);
      const duration = Math.max(
        1,
        Math.round((Date.now() - startedAtMsRef.current) / 1000)
      );
      const payload = {
        session_token: sessionTokenRef.current || undefined,
        duration_seconds: duration,
        device_type: detectDevice(),
        ending_id: finalEndingId || undefined,
        visited_question_ids: finalVisited,
        answers: finalVisited
          .filter((qid) => qid in finalAnswers && finalAnswers[qid] !== undefined)
          .map((qid) => ({
            question_id: qid,
            value: finalAnswers[qid],
          })),
      };

      try {
        const res = isPreview
          ? await api.submitPreviewForm(form.id, payload)
          : await api.submitPublicForm(form.slug, payload);
        const targetEnding =
          res.ending ||
          form.endings.find((e) => e.id === finalEndingId) ||
          form.endings[0];
        setDirection("forward");
        setStage({ kind: "ending", ending: targetEnding });
      } catch (err) {
        if (err instanceof ApiError && err.data?.errors) {
          const errs = err.data.errors as Record<string, string | string[]>;
          const firstEntry = Object.entries(errs)[0];
          if (firstEntry) {
            const [badQid, msgVal] = firstEntry;
            const msg = Array.isArray(msgVal) ? msgVal[0] : String(msgVal);
            if (form.questions.some((q) => q.id === badQid)) {
              setDirection("backward");
              setStage({ kind: "question", questionId: badQid });
            }
            setFieldError(msg);
          } else {
            setFieldError(err.message);
          }
        } else {
          setFieldError("Failed to submit response. Please try again.");
        }
      } finally {
        setSubmitting(false);
      }
    },
    [form.id, form.slug, form.endings, form.questions, isPreview]
  );

  const handleAdvance = useCallback(
    (overrideValue?: AnswerValue) => {
      if (submitting) return;
      if (stage.kind === "welcome") {
        handleStart();
        return;
      }
      if (!currentQuestion) return;

      const currentVal =
        overrideValue !== undefined ? overrideValue : answers[currentQuestion.id];
      const errMsg = validateClientAnswer(currentQuestion, currentVal);
      if (errMsg) {
        setFieldError(errMsg);
        return;
      }

      setFieldError(null);

      const nextAnswers =
        overrideValue !== undefined
          ? { ...answers, [currentQuestion.id]: overrideValue }
          : answers;

      const nextStep = resolveNextStep({
        currentQuestionId: currentQuestion.id,
        answerValue: currentVal,
        questions: form.questions,
        endings: form.endings,
        logicRules: form.logic_rules,
        visitedCount: historyStack.length,
      });

      if (nextStep.type === "question") {
        const nextVisited = historyStack.includes(nextStep.questionId)
          ? historyStack
          : [...historyStack, nextStep.questionId];
        setHistoryStack(nextVisited);
        setDirection("forward");
        setStage({ kind: "question", questionId: nextStep.questionId });
        syncSessionProgress(nextVisited, nextAnswers, nextStep.questionId, true);
      } else {
        const finalVisited = historyStack.includes(currentQuestion.id)
          ? historyStack
          : [...historyStack, currentQuestion.id];
        syncSessionProgress(finalVisited, nextAnswers, currentQuestion.id, true);
        submitAll(nextStep.endingId, finalVisited, nextAnswers);
      }
    },
    [
      submitting,
      stage.kind,
      handleStart,
      currentQuestion,
      answers,
      form.questions,
      form.endings,
      form.logic_rules,
      historyStack,
      syncSessionProgress,
      submitAll,
    ]
  );

  const handleBack = useCallback(() => {
    if (submitting || stage.kind !== "question") return;
    setFieldError(null);
    if (historyStack.length > 1) {
      const nextStack = historyStack.slice(0, -1);
      const prevId = nextStack[nextStack.length - 1];
      setHistoryStack(nextStack);
      setDirection("backward");
      setStage({ kind: "question", questionId: prevId });
    } else if (form.welcome_screen?.enabled) {
      setHistoryStack([]);
      setDirection("backward");
      setStage({ kind: "welcome" });
    }
  }, [submitting, stage.kind, historyStack, form.welcome_screen?.enabled]);

  const handleRestart = useCallback(() => {
    setAnswers({});
    setFieldError(null);
    setDirection("forward");
    startedAtMsRef.current = Date.now();
    if (form.welcome_screen?.enabled) {
      setHistoryStack([]);
      setStage({ kind: "welcome" });
    } else if (form.questions[0]) {
      setHistoryStack([form.questions[0].id]);
      setStage({ kind: "question", questionId: form.questions[0].id });
    }
  }, [form.welcome_screen?.enabled, form.questions]);

  // Global Typeform keyboard shortcuts
  useEffect(() => {
    if (!form.settings.allow_keyboard_nav) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (stage.kind === "ending") return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase() || "";
      const isTextArea = tag === "textarea";
      const isInput = tag === "input" || tag === "select";

      if (e.key === "Enter") {
        if (isTextArea && !(e.ctrlKey || e.metaKey)) return;
        if (tag === "button" || tag === "a") return;
        e.preventDefault();
        handleAdvance();
        return;
      }

      if (e.key === "ArrowUp" && !isTextArea) {
        if (isInput && (target as HTMLInputElement).type === "number") return;
        e.preventDefault();
        handleBack();
        return;
      }

      if (e.key === "ArrowDown" && !isTextArea) {
        if (isInput && (target as HTMLInputElement).type === "number") return;
        e.preventDefault();
        handleAdvance();
        return;
      }

      // Skip letter/number quick-picks when typing in any input
      if (isInput || isTextArea || !currentQuestion) return;

      if (currentQuestion.type === "multiple_choice") {
        const key = e.key.toUpperCase();
        if (key.length === 1 && key >= "A" && key <= "Z") {
          const idx = key.charCodeAt(0) - 65;
          const choices = currentQuestion.settings.choices || [];
          const opt = choices[idx];
          if (opt) {
            e.preventDefault();
            if (currentQuestion.settings.allow_multiple) {
              const curr = Array.isArray(answers[currentQuestion.id])
                ? (answers[currentQuestion.id] as string[])
                : [];
              const next = curr.includes(opt.label)
                ? curr.filter((x) => x !== opt.label)
                : [...curr, opt.label];
              setAnswers((prev) => ({ ...prev, [currentQuestion.id]: next }));
            } else {
              setAnswers((prev) => ({
                ...prev,
                [currentQuestion.id]: opt.label,
              }));
              setTimeout(() => handleAdvance(opt.label), 200);
            }
          }
        }
      }

      if (currentQuestion.type === "yes_no") {
        const key = e.key.toUpperCase();
        if (key === "Y" || key === "N") {
          e.preventDefault();
          const val = key === "Y";
          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }));
          setTimeout(() => handleAdvance(val), 200);
        }
      }

      if (currentQuestion.type === "rating") {
        const num = Number(e.key);
        const maxR = currentQuestion.settings.max_rating || 5;
        if (!Number.isNaN(num) && num >= 1 && num <= maxR) {
          e.preventDefault();
          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: num }));
          setTimeout(() => handleAdvance(num), 200);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    form.settings.allow_keyboard_nav,
    stage.kind,
    currentQuestion,
    answers,
    handleAdvance,
    handleBack,
  ]);

  const canvasStyle = getThemeCanvasStyle(form.theme);
  const canGoBack =
    stage.kind === "question" &&
    (historyStack.length > 1 || Boolean(form.welcome_screen?.enabled));

  return (
    <div
      style={canvasStyle}
      className={`relative flex flex-col justify-center overflow-x-hidden transition-colors duration-300 ${
        constrainedFrame === "mobile"
          ? "w-full h-full overflow-y-auto"
          : embedded
          ? "min-h-[78vh] w-full"
          : "min-h-screen w-full"
      }`}
    >
      {/* Splash Loader with smooth fade-out */}
      <div
        style={canvasStyle}
        className={`${
          embedded ? "absolute" : "fixed"
        } inset-0 z-50 flex flex-col items-center justify-center gap-4 transition-opacity duration-300 ${
          splashDone ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <TypeformLogo className="h-7" />
        <div className="w-40 h-1 rounded-full bg-current/20 overflow-hidden">
          <div className="h-full w-2/3 bg-current rounded-full animate-pulse" />
        </div>
      </div>

      {/* Top 4px Progress Bar */}
      {form.settings.show_progress_bar && (
        <ProgressBar
          percent={progressPercent}
          color={form.theme.button_color}
          embedded={embedded}
        />
      )}

      {/* Main Conversational Stage */}
      <main className="flex-1 flex items-center justify-center py-16">
        {stage.kind === "welcome" && (
          <WelcomeSlide
            welcome={form.welcome_screen}
            questionCount={form.questions.length}
            theme={form.theme}
            onStart={handleStart}
          />
        )}

        {stage.kind === "question" && currentQuestion && (
          <QuestionSlide
            slug={form.slug}
            isPreview={isPreview}
            question={currentQuestion}
            displayNumber={historyStack.length || currentQuestionIndex + 1}
            isLastStep={isNextEnding}
            showNumbers={form.settings.show_question_numbers}
            theme={form.theme}
            value={answers[currentQuestion.id]}
            error={fieldError}
            direction={direction}
            submitting={submitting}
            onChange={(val) => {
              setFieldError(null);
              setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }));
            }}
            onAdvance={() => handleAdvance()}
          />
        )}

        {stage.kind === "ending" && stage.ending && (
          <EndingSlide
            ending={stage.ending}
            theme={form.theme}
            onRestart={handleRestart}
          />
        )}
      </main>

      {/* Bottom-right Navigation Arrows + Typeform Badge */}
      {stage.kind !== "ending" && (
        <BottomNavControls
          canGoBack={canGoBack}
          canGoForward={stage.kind === "question" || stage.kind === "welcome"}
          showPoweredBy={form.settings.show_powered_by}
          buttonColor={form.theme.button_color}
          buttonTextColor={form.theme.button_text_color}
          buttonRadius={form.theme.button_radius}
          embedded={embedded}
          onBack={handleBack}
          onForward={() => handleAdvance()}
        />
      )}
    </div>
  );
}
