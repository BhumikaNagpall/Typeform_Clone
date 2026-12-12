"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  Database,
  FilePlus2,
  Mic,
  Send,
  Sparkles,
} from "lucide-react";
import { QuestionType } from "@/types/form";
import { api } from "@/lib/api";
import { useToast } from "@/components/layout/ToastProvider";
import { TypeformFormsIcon } from "@/components/layout/TypeformLogo";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";

interface StarterBlueprint {
  title: string;
  welcomeTitle: string;
  welcomeDescription: string;
  welcomeButton: string;
  questions: Array<{
    type: QuestionType;
    title: string;
    description?: string;
    required?: boolean;
    settings?: Record<string, unknown>;
  }>;
  endingTitle: string;
  endingDescription: string;
}

const SUGGESTED_PROMPTS: Array<{
  label: string;
  prompt: string;
  blueprint: StarterBlueprint;
}> = [
  {
    label: "Event Planning Intake Form",
    prompt:
      "Create an event planning intake form capturing event type, preferred date and location, guest count, budget, dietary or accessibility needs, and contact email.",
    blueprint: {
      title: "Event Planning Intake",
      welcomeTitle: "Let's plan something special",
      welcomeDescription:
        "Share a few details to help our planning team bring your event to life.",
      welcomeButton: "Let's get started",
      questions: [
        {
          type: "multiple_choice",
          title: "What kind of event are you planning?",
          required: true,
          settings: {
            choices: [
              { id: "e1", label: "Corporate offsite or conference" },
              { id: "e2", label: "Birthday or private celebration" },
              { id: "e3", label: "Product launch or networking mixer" },
              { id: "e4", label: "Workshop or meetup" },
            ],
          },
        },
        {
          type: "short_text",
          title: "When would you like the event to take place?",
          description: "Share an exact date or preferred month.",
          required: true,
        },
        {
          type: "short_text",
          title: "Where would you like to host it?",
          required: true,
        },
        {
          type: "number",
          title: "Approximately how many guests do you expect?",
          required: true,
          settings: { min: 1, max: 5000 },
        },
        {
          type: "dropdown",
          title: "What is your estimated budget range?",
          required: false,
          settings: {
            choices: [
              { id: "b1", label: "Under $2,500" },
              { id: "b2", label: "$2,500 – $10,000" },
              { id: "b3", label: "$10,000 – $25,000" },
              { id: "b4", label: "$25,000+" },
            ],
          },
        },
        {
          type: "long_text",
          title: "Any dietary, accessibility, or special requests?",
          required: false,
        },
        {
          type: "email",
          title: "Where should we send your custom proposal?",
          required: true,
        },
      ],
      endingTitle: "Thanks for sharing!",
      endingDescription:
        "We've received your event details and will follow up within 1 business day.",
    },
  },
  {
    label: "Project Request Form",
    prompt:
      "Build a project request intake form with urgency, project scope, target deadline, stakeholder email, and file brief upload.",
    blueprint: {
      title: "Project Request Intake",
      welcomeTitle: "Submit a new project request",
      welcomeDescription:
        "Tell us about your objectives, timeline, and deliverables so we can prioritize effectively.",
      welcomeButton: "Start request",
      questions: [
        {
          type: "short_text",
          title: "What is the name of your project?",
          required: true,
        },
        {
          type: "multiple_choice",
          title: "How urgent is this request?",
          required: true,
          settings: {
            choices: [
              { id: "u1", label: "Critical — needed this week" },
              { id: "u2", label: "High — needed this month" },
              { id: "u3", label: "Normal — flexible timeline" },
            ],
          },
        },
        {
          type: "long_text",
          title: "Describe the project goals and key deliverables",
          required: true,
        },
        {
          type: "file_upload",
          title: "Attach a brief or reference file (optional)",
          required: false,
          settings: { max_size_mb: 10, allowed_extensions: ["pdf", "png", "jpg", "docx"] },
        },
        {
          type: "email",
          title: "Project owner email",
          required: true,
        },
      ],
      endingTitle: "Request logged!",
      endingDescription: "Our project team will review and assign an owner shortly.",
    },
  },
  {
    label: "Event Feedback Form",
    prompt:
      "Create an event feedback form asking overall rating, what attendees enjoyed, suggestions for improvement, and whether they would attend again.",
    blueprint: {
      title: "Event Feedback",
      welcomeTitle: "Thanks for joining us!",
      welcomeDescription:
        "Your honest feedback helps us make every future session even better.",
      welcomeButton: "Share feedback",
      questions: [
        {
          type: "rating",
          title: "How was your overall experience?",
          required: true,
          settings: { max_rating: 5, shape: "star" },
        },
        {
          type: "multiple_choice",
          title: "Which part of the event did you enjoy most?",
          required: true,
          settings: {
            choices: [
              { id: "f1", label: "Keynote & speakers" },
              { id: "f2", label: "Hands-on workshops" },
              { id: "f3", label: "Networking & community" },
              { id: "f4", label: "Organization & venue" },
            ],
          },
        },
        {
          type: "long_text",
          title: "What could we improve next time?",
          required: false,
        },
        {
          type: "yes_no",
          title: "Would you attend our next event?",
          required: true,
        },
      ],
      endingTitle: "Thank you for sharing!",
      endingDescription: "We appreciate your time and hope to see you soon.",
    },
  },
];

function buildBlueprintFromPrompt(promptText: string): StarterBlueprint {
  const matched = SUGGESTED_PROMPTS.find(
    (s) =>
      s.prompt.toLowerCase() === promptText.toLowerCase() ||
      promptText.toLowerCase().includes(s.label.toLowerCase())
  );
  if (matched) return matched.blueprint;

  const clean = promptText.trim();
  const title = clean.length > 44 ? `${clean.slice(0, 44)}...` : clean;
  const lower = clean.toLowerCase();

  const questions: StarterBlueprint["questions"] = [
    {
      type: "short_text",
      title: "First, what is your name?",
      required: true,
    },
  ];

  if (lower.includes("rating") || lower.includes("feedback") || lower.includes("experience")) {
    questions.push({
      type: "rating",
      title: "How would you rate your experience overall?",
      required: true,
      settings: { max_rating: 5, shape: "star" },
    });
  }
  if (lower.includes("choice") || lower.includes("type") || lower.includes("category")) {
    questions.push({
      type: "multiple_choice",
      title: "Which category best describes your needs?",
      required: true,
      settings: {
        choices: [
          { id: "c1", label: "Personal" },
          { id: "c2", label: "Team / Startup" },
          { id: "c3", label: "Enterprise" },
        ],
      },
    });
  }
  if (lower.includes("budget") || lower.includes("count") || lower.includes("number")) {
    questions.push({
      type: "number",
      title: "What is your estimated count or budget?",
      required: false,
    });
  }
  questions.push({
    type: "long_text",
    title: `Please share details about: ${title}`,
    required: false,
  });
  questions.push({
    type: "email",
    title: "What is the best email address to reach you?",
    required: true,
  });

  return {
    title: title || "AI Generated Form",
    welcomeTitle: "Welcome!",
    welcomeDescription: "Please take a minute to answer a few quick questions.",
    welcomeButton: "Let's get started",
    questions,
    endingTitle: "All done! Thanks for your time.",
    endingDescription: "Your response has been saved.",
  };
}

export function CreateFormStudio() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [prompt, setPrompt] = useState(
    () => searchParams.get("prompt") || ""
  );
  const [generating, setGenerating] = useState(false);
  const [genStep, setGenStep] = useState(0);
  const [crmModal, setCrmModal] = useState(false);

  useEffect(() => {
    document.title = "Typeform - New form";
  }, []);

  const createFromBlueprint = async (bp: StarterBlueprint, fromAi: boolean) => {
    setGenerating(true);
    setGenStep(1);
    try {
      const created = await api.createForm({
        title: bp.title,
        description: fromAi ? "Created via Typeform AI studio" : "",
      });

      await api.updateForm(created.id, {
        welcome_screen: {
          enabled: true,
          title: bp.welcomeTitle,
          description: bp.welcomeDescription,
          button_text: bp.welcomeButton,
          image_url: "",
          show_time_to_complete: true,
        },
      });

      setGenStep(2);

      const defaultQ = created.questions[0];
      for (let i = 0; i < bp.questions.length; i++) {
        const q = bp.questions[i];
        await api.createQuestion(created.id, {
          type: q.type,
          title: q.title,
          description: q.description || "",
          required: q.required ?? false,
          order: i + 1,
          settings: q.settings,
        });
      }
      if (defaultQ) {
        await api.deleteQuestion(created.id, defaultQ.id);
      }

      if (created.endings[0]) {
        await api.updateEnding(created.id, created.endings[0].id, {
          title: bp.endingTitle,
          description: bp.endingDescription,
        });
      }

      setGenStep(3);
      if (fromAi && typeof window !== "undefined") {
        sessionStorage.setItem(
          `tf_ai_created_${created.id}`,
          JSON.stringify({
            prompt: prompt.trim() || bp.title,
            title: bp.title,
            questionCount: bp.questions.length,
          })
        );
      }
      showToast(`Created "${bp.title}"`);
      router.push(`/forms/${created.id}/edit`);
    } catch {
      setGenerating(false);
      showToast("Failed to create form", "error");
    }
  };

  const handleStartFromScratch = async () => {
    setGenerating(true);
    setGenStep(1);
    try {
      const created = await api.createForm({ title: "My new form" });
      showToast("Blank form created");
      router.push(`/forms/${created.id}/edit`);
    } catch {
      setGenerating(false);
      showToast("Failed to create form", "error");
    }
  };

  const handleSubmitPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    const bp = buildBlueprintFromPrompt(prompt);
    createFromBlueprint(bp, true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)]">
      {/* Top Breadcrumb Bar matching Typeform's Forms > New form */}
      <header className="h-14 border-b border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] font-medium"
          >
            <TypeformFormsIcon className="h-4 text-[var(--tf-text-primary)]" />
            <span>Forms</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
          <span className="font-medium">New form</span>
        </div>

        <Link
          href="/workspace"
          className="text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
        >
          Cancel
        </Link>
      </header>

      {/* Main Centered Creation Studio or Builder Skeleton Transition (matching Typeform AI) */}
      {generating ? (
        <main className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-[var(--tf-bg-page)]">
          {/* Left Typeform AI Thinking Panel (matching Image 1) */}
          <aside className="w-full lg:w-72 border-r border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Sparkles className="w-4 h-4 text-[var(--tf-ai-accent)]" />
                  <span>Typeform AI</span>
                </div>
              </div>

              {prompt.trim() && (
                <div className="rounded-xl bg-[#F7F7F8] dark:bg-[var(--tf-bg-elevated)] p-3 text-xs leading-relaxed text-[var(--tf-text-primary)]">
                  {prompt.trim()}
                </div>
              )}

              <div className="flex items-center gap-2 text-xs font-medium text-[var(--tf-text-secondary)] px-1">
                <span className="inline-block w-3 h-1 rounded-full bg-[var(--tf-ai-accent)] animate-pulse" />
                <span>
                  {genStep === 1
                    ? "Thinking..."
                    : genStep === 2
                    ? "Working on your form..."
                    : "Finishing up..."}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-purple-300/70 bg-[var(--tf-bg-surface)] opacity-70">
              <Mic className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
              <span className="text-xs text-[var(--tf-text-secondary)] flex-1">
                Ask Typeform AI
              </span>
              <Send className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
            </div>
          </aside>

          {/* 3-Pane Builder Wireframe Skeleton matching Image 1 */}
          <div className="flex-1 flex min-w-0 p-3 gap-3">
            {/* Left Pages / Endings Skeleton */}
            <div className="hidden md:flex w-56 flex-col gap-3">
              <div className="h-10 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3 flex items-center text-xs text-[var(--tf-text-secondary)]">
                Universal mode
              </div>
              <div className="flex-1 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3 space-y-2.5">
                <span className="text-xs font-semibold">Pages</span>
                <div className="h-9 rounded-lg bg-[var(--tf-bg-elevated)] animate-pulse" />
                <div className="h-9 rounded-lg bg-[var(--tf-bg-elevated)] animate-pulse" />
                <div className="h-9 rounded-lg bg-[var(--tf-bg-elevated)] animate-pulse" />
              </div>
              <div className="h-28 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3">
                <span className="text-xs font-semibold">Endings</span>
              </div>
            </div>

            {/* Center Canvas Wireframe */}
            <div className="flex-1 flex flex-col gap-3 min-w-0">
              <div className="h-11 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3 flex items-center gap-2">
                <div className="h-7 w-28 rounded-lg bg-[var(--tf-bg-elevated)] animate-pulse" />
                <div className="h-5 w-16 rounded bg-[var(--tf-bg-elevated)] animate-pulse" />
              </div>
              <div className="flex-1 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] flex items-center justify-center p-8">
                <div className="w-full max-w-md rounded-xl border border-[var(--tf-border)] bg-[#FAFAFA] dark:bg-[var(--tf-bg-page)] p-8 flex items-center justify-between gap-6">
                  <div className="space-y-3 flex-1">
                    <div className="h-5 w-3/4 rounded bg-[var(--tf-bg-elevated)] animate-pulse" />
                    <div className="h-3.5 w-1/2 rounded bg-[var(--tf-bg-elevated)] animate-pulse" />
                    <div className="h-8 w-24 rounded-md bg-[var(--tf-bg-elevated)] animate-pulse mt-4" />
                  </div>
                  <div className="w-28 h-28 rounded-lg bg-[#E5E5E7] dark:bg-[var(--tf-bg-elevated)] animate-pulse shrink-0" />
                </div>
              </div>
            </div>

            {/* Right Inspector Skeleton */}
            <div className="hidden xl:flex w-64 flex-col gap-3">
              <div className="flex-1 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 space-y-3">
                <div className="h-7 w-full rounded-lg bg-[var(--tf-bg-elevated)] animate-pulse" />
                <div className="h-4 w-24 rounded bg-[var(--tf-bg-elevated)] animate-pulse" />
                <div className="h-9 w-full rounded-lg bg-[var(--tf-bg-elevated)] animate-pulse" />
              </div>
              <div className="h-12 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3 flex items-center justify-between text-xs font-medium text-[var(--tf-text-secondary)]">
                <span>Logic</span>
                <span>+</span>
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col items-center justify-center px-5 py-12">
          <div className="w-full max-w-xl space-y-7 text-center">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--tf-text-secondary)]">
                <Sparkles className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
                <span>Typeform AI</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-medium tracking-tight">
                What would you like to create?
              </h1>
            </div>

            {/* Glowing Prompt Box (matching 00:08) */}
            <form
              onSubmit={handleSubmitPrompt}
              className="rounded-2xl border-2 border-purple-300/80 dark:border-purple-700/70 bg-[var(--tf-bg-surface)] shadow-[0_8px_30px_rgba(139,92,246,0.12)] p-4 text-left space-y-3"
            >
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the form you want to build (e.g., Create an event planning intake form with event type, guest count, budget, and email...)"
                className="w-full bg-transparent text-sm outline-none resize-none leading-relaxed"
              />
              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-2 text-xs text-[var(--tf-text-secondary)]">
                  <Mic className="w-4 h-4" />
                  <span>Press Generate to build questions automatically</span>
                </span>
                <button
                  type="submit"
                  disabled={!prompt.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Generate</span>
                </button>
              </div>
            </form>

            {/* Suggested Prompt Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setPrompt(item.prompt)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] text-xs font-medium transition cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-[var(--tf-ai-accent)]" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* Bottom Two Action Cards: Start from scratch | Sync to CRM */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleStartFromScratch}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] text-sm font-medium shadow-xs transition cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                <span>Start from scratch</span>
              </button>

              <button
                type="button"
                onClick={() => setCrmModal(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] text-sm font-medium shadow-xs transition cursor-pointer"
              >
                <Database className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                <span>Sync to CRM</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)] font-semibold">
                  Soon
                </span>
              </button>
            </div>
          </div>
        </main>
      )}

      <ComingSoonModal
        open={crmModal}
        title="Sync to CRM"
        description="Automatically generate lead forms pre-mapped to HubSpot or Salesforce properties. Coming soon! Use 'Start from scratch' or any AI prompt above to start building right now."
        onClose={() => setCrmModal(false)}
      />
    </div>
  );
}
