"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  FileText,
  Filter,
  Folder,
  Gem,
  Globe,
  Grid,
  HelpCircle,
  LayoutGrid,
  LayoutList,
  Lock,
  Mic,
  Moon,
  MoreHorizontal,
  Palette,
  Plus,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  UserPlus,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { FormSummary } from "@/types/form";
import { api } from "@/lib/api";
import { useThemeMode } from "@/components/layout/ThemeModeProvider";
import { useToast } from "@/components/layout/ToastProvider";
import { TypeformLogo } from "@/components/layout/TypeformLogo";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";
import { PlansModal } from "@/components/layout/PlansModal";
import { FormListTable, FormRowActionHandlers } from "./FormListTable";
import { FormCardGrid } from "./FormCardGrid";

type WorkspaceTab =
  | "forms"
  | "contacts"
  | "automations"
  | "insights"
  | "pages"
  | "research";

interface ExtractedContact {
  email: string;
  sourceForm: string;
  submittedAt: string;
}

export function WorkspaceShell() {
  const router = useRouter();
  const { darkMode, toggleDarkMode } = useThemeMode();
  const { showToast } = useToast();

  const [activeWorkspaceTab, setActiveWorkspaceTab] =
    useState<WorkspaceTab>("forms");
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"updated_at" | "created_at" | "title">(
    "updated_at"
  );
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [privateOpen, setPrivateOpen] = useState(true);
  const [showBanner, setShowBanner] = useState(true);
  const [showStarterCards, setShowStarterCards] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");

  const [contacts, setContacts] = useState<ExtractedContact[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [syncingContacts, setSyncingContacts] = useState(false);

  useEffect(() => {
    const titleMap: Record<WorkspaceTab, string> = {
      forms: "Typeform - Workspaces",
      contacts: "Typeform - Contacts",
      automations: "Typeform - Automations",
      insights: "Typeform - Insights",
      pages: "Typeform - Pages",
      research: "Typeform - Research Flow",
    };
    document.title = titleMap[activeWorkspaceTab];
  }, [activeWorkspaceTab]);

  const [renameTarget, setRenameTarget] = useState<FormSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);
  const [comingSoon, setComingSoon] = useState<{
    title: string;
    description: string;
    badge?: string;
  } | null>(null);
  const [plansOpen, setPlansOpen] = useState(false);

  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string }>>([
    { id: "default", name: "My workspace" },
  ]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState("default");
  const [addWorkspaceOpen, setAddWorkspaceOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [renameWorkspaceOpen, setRenameWorkspaceOpen] = useState(false);
  const [renameWorkspaceDraft, setRenameWorkspaceDraft] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("tf_workspaces_v1");
    if (!raw) return;
    const t = setTimeout(() => {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setWorkspaces(parsed);
        }
      } catch {
        // Ignore invalid JSON
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const persistWorkspaces = (next: Array<{ id: string; name: string }>) => {
    setWorkspaces(next);
    try {
      localStorage.setItem("tf_workspaces_v1", JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];

  const loadForms = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.listForms({
        search: search.trim() || undefined,
        status: statusFilter,
        sort: sortBy,
      });
      setForms(data);
    } catch {
      showToast("Could not connect to Django backend API", "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sortBy, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadForms();
    }, 180);
    return () => clearTimeout(t);
  }, [loadForms]);

  const totalResponses = forms.reduce(
    (acc, f) => acc + (f.response_count || 0),
    0
  );

  const handleSyncContacts = async () => {
    setSyncingContacts(true);
    try {
      const found: ExtractedContact[] = [];
      const seen = new Set<string>();
      for (const f of forms) {
        const res = await api.listResponses(f.id, { limit: 50 });
        for (const item of res.results) {
          for (const ans of item.answers || []) {
            if (
              ans.question_type_snapshot === "email" &&
              ans.value_text &&
              !seen.has(ans.value_text.toLowerCase())
            ) {
              seen.add(ans.value_text.toLowerCase());
              found.push({
                email: ans.value_text,
                sourceForm: f.title,
                submittedAt: item.submitted_at,
              });
            }
          }
        }
      }
      setContacts(found);
      showToast(
        found.length > 0
          ? `Synced ${found.length} contact(s) from form responses`
          : "No email responses found yet"
      );
    } catch {
      showToast("Failed to sync contacts", "error");
    } finally {
      setSyncingContacts(false);
    }
  };

  const handleAiPromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    router.push(`/workspace/new?prompt=${encodeURIComponent(aiPrompt.trim())}`);
  };

  const handlers: FormRowActionHandlers = {
    onRename: (form) => {
      setRenameTarget(form);
      setRenameValue(form.title);
    },
    onDuplicate: async (form) => {
      try {
        await api.duplicateForm(form.id);
        showToast(`Duplicated "${form.title}"`);
        loadForms();
      } catch {
        showToast("Failed to duplicate form", "error");
      }
    },
    onTogglePublish: async (form) => {
      const next = form.status === "published" ? "draft" : "published";
      try {
        await api.publishForm(form.id, next);
        showToast(
          next === "published"
            ? `"${form.title}" is now published`
            : `"${form.title}" moved to draft`
        );
        loadForms();
      } catch {
        showToast("Failed to update publish status", "error");
      }
    },
    onCopyLink: async (form) => {
      const url = `${window.location.origin}/f/${form.slug}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast(
          form.status === "published"
            ? "Public form link copied!"
            : "Link copied (publish form to accept public responses)"
        );
      } catch {
        showToast(url, "info");
      }
    },
    onDelete: (form) => setDeleteTarget(form),
  };

  const confirmRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed) return;
    try {
      await api.updateForm(renameTarget.id, { title: trimmed });
      setRenameTarget(null);
      showToast("Form renamed");
      loadForms();
    } catch {
      showToast("Failed to rename form", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteForm(deleteTarget.id);
      setDeleteTarget(null);
      showToast("Form deleted");
      loadForms();
    } catch {
      showToast("Failed to delete form", "error");
    }
  };

  const workspaceTabs: Array<{
    key: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    diamond?: boolean;
  }> = [
    { key: "forms", label: "Forms", icon: FileText },
    { key: "contacts", label: "Contacts", icon: Users },
    { key: "automations", label: "Automations", icon: Workflow },
    { key: "insights", label: "Insights", icon: BarChart3, diamond: true },
    { key: "pages", label: "Pages", icon: LayoutGrid },
    { key: "research", label: "Research Flow", icon: Search },
  ];

  return (
    <div className="min-h-screen flex bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)]">
      <div className="flex-1 min-w-0 flex flex-col">
      {/* Row 1: Top Global Header (matching admin.typeform.com) */}
      <header className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4 bg-[var(--tf-bg-surface)]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            title="Back to Typeform Landing Page"
            className="text-[var(--tf-text-primary)] hover:opacity-80 transition"
          >
            <TypeformLogo className="h-5" />
          </Link>
          <div className="flex items-center gap-2 pl-1">
            <span className="w-7 h-7 rounded-md bg-[#4F7CAC] text-white text-xs font-semibold flex items-center justify-center">
              B
            </span>
            <button
              type="button"
              onClick={() =>
                setComingSoon({
                  badge: "Workspace Profile",
                  title: "bhumika.workspace",
                  description:
                    "Default creator organization workspace with SQLite persistence. Multi-user switching is simplified per assignment scope.",
                })
              }
              className="inline-flex items-center gap-1 text-sm font-medium text-[var(--tf-text-primary)] hover:opacity-80 cursor-pointer"
            >
              <span>bhumika.workspace</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() =>
              setComingSoon({
                title: "Integrations Hub",
                description:
                  "Connect Google Sheets, Slack, HubSpot, Notion, and custom webhooks directly from your workspace. Coming soon!",
              })
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Integrations</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setComingSoon({
                title: "Brand Kit",
                description:
                  "Save organization-wide brand logos and palettes. Form-level custom themes, fonts, and colors are live in every form's Design tab!",
              })
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Brand kit</span>
          </button>

          <Link
            href="/f/product-feedback-nps-survey"
            className="hidden md:inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] transition"
          >
            Live Demo
          </Link>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] transition cursor-pointer"
            aria-label="Toggle dark mode"
            title={darkMode ? "Light mode" : "Dark mode"}
          >
            {darkMode ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setComingSoon({
                badge: "Workspace Guide",
                title: "Creator Workspace Help",
                description:
                  "Create or edit forms, drag-and-drop questions, customize themes, configure branching logic, publish share links, and inspect response analytics.",
              })
            }
            className="p-1.5 rounded-full text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
            aria-label="Help"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-900 dark:bg-sky-900 dark:text-sky-100 font-semibold text-xs flex items-center justify-center">
            B.
          </div>
        </div>
      </header>

      {/* Dismissible Typeform Plan/Workspace Banner */}
      {showBanner && (
        <div className="mx-4 sm:mx-6 mt-2 mb-1 px-4 py-2 rounded-lg border border-emerald-600/30 bg-emerald-50/60 dark:bg-emerald-950/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 mx-auto">
            <Gem className="w-3.5 h-3.5 text-[#026451] dark:text-emerald-400 shrink-0" />
            <span className="text-[var(--tf-text-primary)]">
              You can collect unlimited form responses locally — view upgrade
              tiers anytime.
            </span>
            <button
              type="button"
              onClick={() => setPlansOpen(true)}
              className="px-2.5 py-1 rounded-md bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] font-medium hover:opacity-90 cursor-pointer"
            >
              Get more responses
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="p-0.5 text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Row 2: Workspace Navigation Tabs Row (matching admin.typeform.com) */}
      <div className="px-4 sm:px-6 border-b border-[var(--tf-border)] bg-[var(--tf-bg-surface)] flex items-center gap-6 overflow-x-auto">
        {workspaceTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeWorkspaceTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveWorkspaceTab(tab.key)}
              className={`h-11 inline-flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap border-b-2 transition cursor-pointer ${
                active
                  ? "border-[var(--tf-text-primary)] text-[var(--tf-text-primary)] font-medium"
                  : "border-transparent text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.diamond && (
                <Gem className="w-3.5 h-3.5 text-[#026451] dark:text-emerald-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Workspace Area */}
      {activeWorkspaceTab === "forms" && (
        <div className="flex-1 flex flex-col lg:flex-row bg-[var(--tf-bg-page)]">
          {/* Left Sidebar (sticky to viewport like Typeform) */}
          <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 flex flex-col justify-between gap-6 lg:sticky lg:top-0 lg:h-[calc(100vh-148px)]">
            <div className="space-y-4">
              <Link
                href="/workspace/new"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 transition shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create form</span>
              </Link>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search"
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
                />
              </div>

              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between px-1.5 text-xs font-medium text-[var(--tf-text-secondary)]">
                  <span className="inline-flex items-center gap-2">
                    <Folder className="w-3.5 h-3.5" />
                    Workspaces
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNewWorkspaceName("");
                      setAddWorkspaceOpen(true);
                    }}
                    className="p-0.5 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                    aria-label="Add workspace"
                    title="Add workspace"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPrivateOpen((v) => !v)}
                  className="w-full flex items-center justify-between px-2 py-1 text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
                >
                  <span>Private</span>
                  {privateOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>

                {privateOpen && (
                  <div className="space-y-1">
                    {workspaces.map((ws) => {
                      const isActive = ws.id === activeWorkspace.id;
                      return (
                        <button
                          key={ws.id}
                          type="button"
                          onClick={() => setActiveWorkspaceId(ws.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium cursor-pointer transition ${
                            isActive
                              ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                              : "text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)]/60"
                          }`}
                        >
                          <span className="truncate">{ws.name}</span>
                          {ws.id === "default" && (
                            <span className="text-xs font-semibold text-[var(--tf-text-secondary)]">
                              {forms.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[var(--tf-border)]">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--tf-text-secondary)]">
                    Responses collected
                  </span>
                  <span className="font-semibold">{totalResponses} / ∞</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--tf-bg-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--tf-emerald)] transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(10, totalResponses * 3))}%`,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPlansOpen(true)}
                  className="w-full py-1.5 px-3 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] text-xs font-medium text-[var(--tf-text-primary)] transition cursor-pointer"
                >
                  Increase response limit
                </button>
              </div>

              {/* Ask Typeform AI Input Bar (matching Typeform sidebar) */}
              <form
                onSubmit={handleAiPromptSubmit}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)]"
              >
                <Mic className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] shrink-0" />
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask Typeform AI"
                  className="flex-1 bg-transparent text-xs outline-none min-w-0"
                />
                <button
                  type="submit"
                  className="text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
                  aria-label="Create with prompt"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </aside>

          {/* Main Forms Panel */}
          <main className="flex-1 p-5 sm:p-7 max-w-7xl w-full mx-auto space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-medium tracking-tight">
                  {activeWorkspace.name}
                </h1>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setWorkspaceMenuOpen((v) => !v)}
                    aria-label="Workspace actions"
                    className="p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {workspaceMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-30"
                        onClick={() => setWorkspaceMenuOpen(false)}
                      />
                      <div className="absolute left-0 mt-1 w-40 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl z-40 p-1.5 text-xs space-y-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setWorkspaceMenuOpen(false);
                            setRenameWorkspaceDraft(activeWorkspace.name);
                            setRenameWorkspaceOpen(true);
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                        >
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWorkspaceMenuOpen(false);
                            if (workspaces.length <= 1) {
                              showToast(
                                "Cannot leave your default personal workspace",
                                "error"
                              );
                            } else {
                              const next = workspaces.filter(
                                (w) => w.id !== activeWorkspace.id
                              );
                              persistWorkspaces(next);
                              setActiveWorkspaceId(next[0].id);
                              showToast(`Left "${activeWorkspace.name}"`);
                            }
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                        >
                          Leave
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWorkspaceMenuOpen(false);
                            if (workspaces.length <= 1) {
                              showToast(
                                "At least one workspace must remain",
                                "error"
                              );
                            } else {
                              const next = workspaces.filter(
                                (w) => w.id !== activeWorkspace.id
                              );
                              persistWorkspaces(next);
                              setActiveWorkspaceId(next[0].id);
                              showToast(`Deleted "${activeWorkspace.name}"`);
                            }
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setComingSoon({
                      title: "Team Collaboration & Sharing",
                      description:
                        "Invite teammates to collaborate on forms and review results together. Coming soon!",
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Invite</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-0.5 text-xs">
                  {(["all", "published", "draft"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1.5 rounded-md capitalize font-medium cursor-pointer transition ${
                        statusFilter === st
                          ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                          : "text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as "updated_at" | "created_at" | "title"
                    )
                  }
                  aria-label="Sort forms"
                  className="px-3 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs font-medium outline-none cursor-pointer"
                >
                  <option value="updated_at">Date updated</option>
                  <option value="created_at">Date created</option>
                  <option value="title">Alphabetical</option>
                </select>

                <div className="inline-flex rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      viewMode === "list"
                        ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                        : "text-[var(--tf-text-secondary)]"
                    }`}
                  >
                    <LayoutList className="w-3.5 h-3.5" />
                    <span>List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                      viewMode === "grid"
                        ? "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-primary)]"
                        : "text-[var(--tf-text-secondary)]"
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 2 Quick-Start AI Suggestion Cards matching admin.typeform.com */}
            {showStarterCards && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  {
                    text: "Let people submit requests with urgency, impact, and needed-by dates, helping you prioritize work cleanly.",
                    prompt: "Project Request Form",
                  },
                  {
                    text: "Capture event type, preferred date, location, guest count, and budget so every event starts organized.",
                    prompt: "Event Planning Intake Form",
                  },
                ].map((card) => (
                  <div
                    key={card.prompt}
                    className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <span className="p-2 rounded-lg bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)] shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <div className="space-y-2.5">
                        <p className="text-xs text-[var(--tf-text-secondary)] leading-relaxed">
                          {card.text}
                        </p>
                        <Link
                          href={`/workspace/new?prompt=${encodeURIComponent(
                            card.prompt
                          )}`}
                          className="inline-flex items-center px-3 py-1 rounded-md border border-[var(--tf-border)] text-xs font-medium hover:bg-[var(--tf-bg-elevated)]"
                        >
                          Create form
                        </Link>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowStarterCards(false)}
                      className="p-0.5 text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
                      aria-label="Hide suggestion cards"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] animate-pulse"
                  />
                ))}
              </div>
            ) : forms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--tf-border)] bg-[var(--tf-bg-surface)] py-16 px-6 text-center space-y-3">
                <p className="text-base font-medium">No forms found</p>
                <p className="text-sm text-[var(--tf-text-secondary)]">
                  {search || statusFilter !== "all"
                    ? "Try clearing your search or status filter."
                    : "Create your first conversational form to start collecting responses."}
                </p>
                <Link
                  href="/workspace/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)]"
                >
                  <Plus className="w-4 h-4" />
                  Create a new form
                </Link>
              </div>
            ) : viewMode === "list" ? (
              <FormListTable forms={forms} handlers={handlers} />
            ) : (
              <FormCardGrid forms={forms} handlers={handlers} />
            )}
          </main>
        </div>
      )}

      {/* Contacts Tab (exact match to media_1797065873147_beb54028.jpg) */}
      {activeWorkspaceTab === "contacts" && (
        <div className="flex-1 flex flex-col lg:flex-row bg-[var(--tf-bg-page)]">
          <aside className="w-full lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleSyncContacts}
                disabled={syncingContacts}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-[var(--tf-border)] text-xs font-medium hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>
                  {syncingContacts ? "Syncing..." : "Add contact"}
                </span>
              </button>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1 text-xs font-medium text-[var(--tf-text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Contact lists
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setComingSoon({
                        title: "Custom Contact Lists",
                        description:
                          "Segment contacts into custom smart lists. Coming soon!",
                      })
                    }
                    className="p-0.5 rounded border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--tf-bg-elevated)] text-xs font-medium">
                  <span>All contacts</span>
                  <span className="text-[var(--tf-text-secondary)]">
                    {contacts.length}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-[var(--tf-border)] text-xs text-[var(--tf-text-secondary)]">
              <button
                type="button"
                onClick={() =>
                  setComingSoon({
                    title: "Contact Permissions",
                    description:
                      "Manage GDPR consent and workspace access rules for contacts. Coming soon!",
                  })
                }
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] text-left cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Contact permissions</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setComingSoon({
                    title: "Contact Settings",
                    description:
                      "Configure automatic field mapping across forms. Coming soon!",
                  })
                }
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] text-left cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Contact settings</span>
              </button>
            </div>
          </aside>

          <main className="flex-1 p-5 sm:p-7 max-w-6xl w-full mx-auto space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-medium">All contacts</h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs font-medium text-[var(--tf-text-secondary)]">
                <Globe className="w-3.5 h-3.5" />
                Public
              </span>
            </div>

            {/* Search / Filter / Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="relative w-56">
                  <Search className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    placeholder="Search contacts"
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSyncContacts}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs font-medium hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filter</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setComingSoon({
                      title: "Column Preferences",
                      description:
                        "Customize visible contact properties. Coming soon!",
                    })
                  }
                  className="p-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                  aria-label="Contact view settings"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleSyncContacts}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] cursor-pointer"
                >
                  <span>Actions</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {contacts.length === 0 ? (
              <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] py-24 px-6 text-center space-y-3">
                <h2 className="text-xl font-medium">
                  Ready to build your contact list?
                </h2>
                <p className="text-sm text-[var(--tf-text-secondary)]">
                  Create contacts automatically from forms.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleSyncContacts}
                    disabled={syncingContacts}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--tf-border)] text-xs font-medium hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {syncingContacts ? "Syncing..." : "Sync from forms"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setComingSoon({
                        title: "Import Contacts",
                        description:
                          "Bulk CSV contact import is coming soon! Click 'Sync from forms' to populate contacts from your live form responses.",
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--tf-border)] text-xs font-medium hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import contacts</span>
                  </button>
                </div>
                <p className="text-xs text-[var(--tf-text-secondary)] pt-1">
                  Or,{" "}
                  <button
                    type="button"
                    onClick={handleSyncContacts}
                    className="underline hover:text-[var(--tf-text-primary)] cursor-pointer"
                  >
                    add individually.
                  </button>
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--tf-bg-page)] border-b border-[var(--tf-border)] text-xs text-[var(--tf-text-secondary)]">
                    <tr>
                      <th className="px-5 py-3 font-medium">Email</th>
                      <th className="px-5 py-3 font-medium">Source Form</th>
                      <th className="px-5 py-3 font-medium text-right">
                        Submitted
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--tf-border)]">
                    {contacts
                      .filter((c) =>
                        c.email
                          .toLowerCase()
                          .includes(contactSearch.trim().toLowerCase())
                      )
                      .map((c) => (
                        <tr key={c.email}>
                          <td className="px-5 py-3 font-medium">{c.email}</td>
                          <td className="px-5 py-3 text-[var(--tf-text-secondary)]">
                            {c.sourceForm}
                          </td>
                          <td className="px-5 py-3 text-right text-xs text-[var(--tf-text-secondary)]">
                            {new Date(c.submittedAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </main>
        </div>
      )}

      {/* Automations / Insights / Pages / Research Flow Views */}
      {activeWorkspaceTab !== "forms" && activeWorkspaceTab !== "contacts" && (
        <main className="flex-1 bg-[var(--tf-bg-page)] p-8 flex items-center justify-center">
          <div className="max-w-lg w-full rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-8 text-center space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)]">
              <Sparkles className="w-3.5 h-3.5" />
              Coming Soon
            </span>
            <h2 className="text-xl font-semibold capitalize">
              {activeWorkspaceTab === "research"
                ? "Research Flow"
                : activeWorkspaceTab}
            </h2>
            <p className="text-sm text-[var(--tf-text-secondary)] leading-relaxed">
              {activeWorkspaceTab === "insights"
                ? "Workspace-wide cross-form Insights are coming soon. Individual form performance, drop-off funnels, and response summaries are live under each form's Results tab!"
                : "This workspace module is included as a Typeform UI placeholder per assignment scope. Open any form in Forms to edit questions, branching logic, custom themes, and results."}
            </p>
            <button
              type="button"
              onClick={() => setActiveWorkspaceTab("forms")}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] cursor-pointer"
            >
              Back to Forms
            </button>
          </div>
        </main>
      )}

      {/* Modals */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setRenameTarget(null)}
        >
          <form
            onSubmit={confirmRename}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Rename form</h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="p-1 rounded hover:bg-[var(--tf-bg-elevated)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={renameValue}
              autoFocus
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-3.5 py-1.5 rounded-lg text-sm border border-[var(--tf-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-semibold">Delete form?</h3>
            <p className="text-sm text-[var(--tf-text-secondary)]">
              Are you sure you want to delete{" "}
              <strong className="text-[var(--tf-text-primary)]">
                {deleteTarget.title}
              </strong>
              ? All questions and collected responses will be permanently removed.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 rounded-lg text-sm border border-[var(--tf-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ComingSoonModal
        open={Boolean(comingSoon)}
        title={comingSoon?.title || ""}
        description={comingSoon?.description || ""}
        badge={comingSoon?.badge}
        onClose={() => setComingSoon(null)}
      />

      {/* Add Workspace Modal matching Image 1 */}
      {addWorkspaceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setAddWorkspaceOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newWorkspaceName.trim();
              if (!clean) return;
              const newWs = { id: `ws-${Date.now()}`, name: clean };
              persistWorkspaces([...workspaces, newWs]);
              setActiveWorkspaceId(newWs.id);
              setAddWorkspaceOpen(false);
              showToast(`Workspace "${clean}" created`);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Add workspace</h3>
              <button
                type="button"
                onClick={() => setAddWorkspaceOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--tf-text-secondary)]">
                Workspace name
              </label>
              <input
                type="text"
                autoFocus
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                placeholder="New workspace"
                className="w-full px-3 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddWorkspaceOpen(false)}
                className="px-4 py-2 rounded-lg text-sm border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newWorkspaceName.trim()}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] disabled:opacity-40 cursor-pointer"
              >
                Add workspace
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Workspace Modal matching Image 3 */}
      {renameWorkspaceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setRenameWorkspaceOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = renameWorkspaceDraft.trim();
              if (!clean) return;
              persistWorkspaces(
                workspaces.map((w) =>
                  w.id === activeWorkspace.id ? { ...w, name: clean } : w
                )
              );
              setRenameWorkspaceOpen(false);
              showToast(`Renamed workspace to "${clean}"`);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Rename workspace</h3>
              <button
                type="button"
                onClick={() => setRenameWorkspaceOpen(false)}
                className="p-1 rounded hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={renameWorkspaceDraft}
              onChange={(e) => setRenameWorkspaceDraft(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
              required
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameWorkspaceOpen(false)}
                className="px-3.5 py-1.5 rounded-lg text-sm border border-[var(--tf-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />
      </div>
    </div>
  );
}
