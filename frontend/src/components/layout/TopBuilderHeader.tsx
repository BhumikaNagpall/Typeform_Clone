"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Copy,
  Eye,
  Globe,
  HelpCircle,
  Moon,
  Send,
  Sun,
} from "lucide-react";
import { FormDetail } from "@/types/form";
import { api } from "@/lib/api";
import { useThemeMode } from "./ThemeModeProvider";
import { useToast } from "./ToastProvider";
import { TypeformFormsIcon } from "./TypeformLogo";
import { ComingSoonModal } from "./ComingSoonModal";
import { PlansModal } from "./PlansModal";

export type BuilderMainTab =
  | "content"
  | "workflow"
  | "connect"
  | "share"
  | "results";

interface TopBuilderHeaderProps {
  form: FormDetail;
  activeTab: BuilderMainTab;
  onSelectTab?: (tab: Exclude<BuilderMainTab, "results">) => void;
  onFormUpdated: (updated: FormDetail) => void;
}

export function TopBuilderHeader({
  form,
  activeTab,
  onSelectTab,
  onFormUpdated,
}: TopBuilderHeaderProps) {
  const { darkMode, toggleDarkMode } = useThemeMode();
  const { showToast } = useToast();
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(form.title);
  const [publishing, setPublishing] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);

  const commitTitle = async () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === form.title) {
      setTitleDraft(form.title);
      return;
    }
    try {
      const updated = await api.updateForm(form.id, { title: trimmed });
      onFormUpdated(updated);
      showToast("Form renamed");
    } catch {
      setTitleDraft(form.title);
      showToast("Failed to rename form", "error");
    }
  };

  const handlePublishOrCopy = async () => {
    if (form.status === "published") {
      const shareUrl = `${window.location.origin}/f/${form.slug}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Public form link copied to clipboard");
      } catch {
        showToast(`Share URL: /f/${form.slug}`, "info");
      }
      return;
    }

    setPublishing(true);
    try {
      const updated = await api.publishForm(form.id, "published");
      onFormUpdated(updated);
      const shareUrl = `${window.location.origin}/f/${updated.slug}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("Form published & link copied!");
      } catch {
        showToast("Form published!");
      }
    } catch {
      showToast("Failed to publish form", "error");
    } finally {
      setPublishing(false);
    }
  };

  const tabs: Array<{
    key: BuilderMainTab;
    label: string;
    href: string;
  }> = [
    { key: "content", label: "Content", href: `/forms/${form.id}/edit?tab=content` },
    { key: "workflow", label: "Workflow", href: `/forms/${form.id}/edit?tab=workflow` },
    { key: "connect", label: "Connect", href: `/forms/${form.id}/edit?tab=connect` },
    { key: "share", label: "Share", href: `/forms/${form.id}/edit?tab=share` },
    { key: "results", label: "Results", href: `/forms/${form.id}/results` },
  ];

  return (
    <>
      <header className="h-14 shrink-0 bg-[var(--tf-bg-surface)] border-b border-[var(--tf-border)] px-4 flex items-center justify-between gap-4 z-30">
        {/* Left Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0 max-w-[280px]">
          <Link
            href="/workspace"
            className="flex items-center gap-1.5 text-sm font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] transition shrink-0"
          >
            <TypeformFormsIcon className="h-4 text-[var(--tf-text-primary)]" />
            <span>Forms</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] shrink-0" />
          {editingTitle ? (
            <input
              type="text"
              value={titleDraft}
              autoFocus
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTitle();
                if (e.key === "Escape") {
                  setTitleDraft(form.title);
                  setEditingTitle(false);
                }
              }}
              className="text-sm font-medium bg-[var(--tf-bg-elevated)] border border-[var(--tf-border)] rounded px-2 py-1 text-[var(--tf-text-primary)] outline-none min-w-[120px] max-w-[200px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(form.title);
                setEditingTitle(true);
              }}
              title="Click to rename form"
              className="text-sm font-medium text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] px-2 py-1 rounded truncate cursor-pointer transition"
            >
              {form.title}
            </button>
          )}
        </div>

        {/* Center Tabs */}
        <nav
          aria-label="Form builder sections"
          className="flex items-center h-full gap-1 sm:gap-5 overflow-x-auto"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            const baseClass = `h-full inline-flex items-center px-1.5 text-sm transition whitespace-nowrap border-b-2 ${
              isActive
                ? "border-[var(--tf-text-primary)] text-[var(--tf-text-primary)] font-medium"
                : "border-transparent text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
            }`;

            if (tab.key !== "results" && onSelectTab) {
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onSelectTab(tab.key as Exclude<BuilderMainTab, "results">)}
                  className={`${baseClass} cursor-pointer`}
                >
                  {tab.label}
                </button>
              );
            }

            return (
              <Link key={tab.key} href={tab.href} className={baseClass}>
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
              form.status === "published"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]"
            }`}
          >
            <Globe className="w-3 h-3" />
            {form.status === "published" ? "Published" : "Draft"}
          </span>

          <button
            type="button"
            onClick={toggleDarkMode}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="p-2 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] transition cursor-pointer"
            aria-label="Toggle dark mode"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href={`/preview/${form.id}`}
            title="Interactive Preview"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] transition"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </Link>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublishOrCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
          >
            {form.status === "published" ? (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy link</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>{publishing ? "Publishing..." : "Publish"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setPlansOpen(true)}
            className="hidden lg:inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#026451] text-white hover:opacity-90 transition cursor-pointer"
          >
            View plans
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="hidden sm:inline-flex p-1.5 rounded-full text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
            aria-label="Help"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((v) => !v)}
              title="Creator Workspace (Default User)"
              className="w-8 h-8 rounded-full bg-sky-100 text-sky-900 dark:bg-sky-900 dark:text-sky-100 font-semibold text-xs flex items-center justify-center shrink-0 cursor-pointer hover:ring-2 hover:ring-[var(--tf-border)] transition"
            >
              B.
            </button>

            {accountMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setAccountMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl z-40 p-2 text-xs space-y-1">
                  <div className="px-2.5 py-2 border-b border-[var(--tf-border)] mb-1">
                    <p className="font-semibold text-[var(--tf-text-primary)]">
                      Bhumika (Default Creator)
                    </p>
                    <p className="text-[11px] text-[var(--tf-text-secondary)]">
                      Simplified demo auth — no sign-in required
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      setTeamModalOpen(true);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[var(--tf-bg-elevated)] text-left cursor-pointer"
                  >
                    <span>Team collaboration &amp; sharing</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--tf-ai-bg)] text-[var(--tf-ai-accent)] font-semibold">
                      Soon
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleDarkMode();
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[var(--tf-bg-elevated)] text-left cursor-pointer"
                  >
                    <span>{darkMode ? "Switch to light mode" : "Switch to dark mode"}</span>
                  </button>
                  <Link
                    href="/workspace"
                    onClick={() => setAccountMenuOpen(false)}
                    className="block w-full px-2.5 py-2 rounded-lg hover:bg-[var(--tf-bg-elevated)] text-left"
                  >
                    Back to Workspace
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <ComingSoonModal
        open={helpOpen}
        badge="Creator Shortcuts"
        title="Typeform Builder Quick Guide"
        description="Drag questions on the left outline to reorder them, click directly inside the canvas to edit titles and descriptions inline, customize colors & fonts under Design, add conditional branches in Workflow, and hit Publish to share your public /f/<slug> link."
        onClose={() => setHelpOpen(false)}
      />

      <ComingSoonModal
        open={teamModalOpen}
        badge="Team Plan — Coming Soon"
        title="Team Collaboration & Sharing"
        description="Invite teammates with editor or viewer permissions, leave review comments, and organize shared workspaces. Placeholder section per assignment scope."
        onClose={() => setTeamModalOpen(false)}
      />

      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />
    </>
  );
}
