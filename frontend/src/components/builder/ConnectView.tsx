"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  Code2,
  FileSpreadsheet,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Users,
  Webhook,
  Zap,
} from "lucide-react";
import { ComingSoonModal } from "@/components/layout/ComingSoonModal";

interface IntegrationItem {
  name: string;
  category:
    | "Analytics & reporting"
    | "Automation"
    | "Collaboration"
    | "Developer tools"
    | "Documents"
    | "Lead generation";
  description: string;
  buttonLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconFg: string;
}

const INTEGRATIONS: IntegrationItem[] = [
  {
    name: "Typeform contacts",
    category: "Lead generation",
    description:
      "Map form responses to create or update your contacts and trigger automations.",
    buttonLabel: "Manage form mapping",
    icon: Users,
    iconBg: "#EDE9FE",
    iconFg: "#5B21B6",
  },
  {
    name: "Google Sheets",
    category: "Documents",
    description:
      "Send new submissions straight into a spreadsheet in real time.",
    buttonLabel: "Connect",
    icon: FileSpreadsheet,
    iconBg: "#E5E7EB",
    iconFg: "#262627",
  },
  {
    name: "Slack",
    category: "Collaboration",
    description: "Post instant response notifications to any Slack channel.",
    buttonLabel: "Connect",
    icon: MessageSquare,
    iconBg: "#F3F4F6",
    iconFg: "#262627",
  },
  {
    name: "Facebook Pixel",
    category: "Analytics & reporting",
    description:
      "Add your Facebook pixel ID and track conversion events across your form.",
    buttonLabel: "Connect",
    icon: Code2,
    iconBg: "#DBEAFE",
    iconFg: "#1E40AF",
  },
  {
    name: "HubSpot",
    category: "Lead generation",
    description:
      "Create or update leads and contacts automatically on submit.",
    buttonLabel: "Connect",
    icon: Zap,
    iconBg: "#FEF3C7",
    iconFg: "#92400E",
  },
  {
    name: "Webhooks",
    category: "Developer tools",
    description:
      "Stream JSON response events to your custom API endpoint.",
    buttonLabel: "Connect",
    icon: Webhook,
    iconBg: "#F3F4F6",
    iconFg: "#262627",
  },
  {
    name: "Notion",
    category: "Collaboration",
    description: "Turn incoming form entries into Notion database rows.",
    buttonLabel: "Connect",
    icon: Sparkles,
    iconBg: "#F3F4F6",
    iconFg: "#262627",
  },
  {
    name: "Email Alerts",
    category: "Automation",
    description:
      "Deliver formatted summaries to your inbox after every entry.",
    buttonLabel: "Connect",
    icon: Mail,
    iconBg: "#FCE7F3",
    iconFg: "#9D174D",
  },
];

const CATEGORIES = [
  "All",
  "Analytics & reporting",
  "Automation",
  "Collaboration",
  "Developer tools",
  "Documents",
  "Lead generation",
] as const;

export function ConnectView() {
  const [subTab, setSubTab] = useState<"integrations" | "webhooks">(
    "integrations"
  );
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [zapierPrompt, setZapierPrompt] = useState("");
  const [selectedIntegration, setSelectedIntegration] = useState<{
    name: string;
    description: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INTEGRATIONS.filter((item) => {
      const catMatch =
        activeCategory === "All" || item.category === activeCategory;
      const qMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [search, activeCategory]);

  const countForCategory = (cat: string) =>
    cat === "All"
      ? INTEGRATIONS.length
      : INTEGRATIONS.filter((i) => i.category === cat).length;

  return (
    <div className="flex-1 overflow-y-auto bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)]">
      {/* Sub-navigation INTEGRATIONS | WEBHOOKS (matching media_1797065065955_e71a542d.jpg) */}
      <div className="max-w-5xl mx-auto px-6 pt-5 border-b border-[var(--tf-border)] flex items-center gap-6 text-xs font-semibold tracking-wider">
        <button
          type="button"
          onClick={() => setSubTab("integrations")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            subTab === "integrations"
              ? "border-[var(--tf-text-primary)] text-[var(--tf-text-primary)]"
              : "border-transparent text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
          }`}
        >
          INTEGRATIONS
        </button>
        <button
          type="button"
          onClick={() => setSubTab("webhooks")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            subTab === "webhooks"
              ? "border-[var(--tf-text-primary)] text-[var(--tf-text-primary)]"
              : "border-transparent text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)]"
          }`}
        >
          WEBHOOKS
        </button>
      </div>

      {subTab === "integrations" ? (
        <div className="max-w-5xl mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Left Categories Sidebar */}
          <aside className="md:col-span-4 space-y-5">
            <div>
              <h2 className="text-xl font-normal leading-snug">
                Connect Typeform to your favorite apps
              </h2>
              <p className="text-xs text-[var(--tf-text-secondary)] mt-1.5 leading-relaxed">
                Create automated, efficient workflows that work for you.
              </p>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search integrations"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs outline-none focus:border-[var(--tf-text-primary)]"
              />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold px-2 pb-1">Categories</p>
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                      active
                        ? "bg-[var(--tf-bg-elevated)] font-medium text-[var(--tf-text-primary)]"
                        : "text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)]/60"
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="tabular-nums opacity-75">
                      {countForCategory(cat)}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Integration List */}
          <div className="md:col-span-8 space-y-3.5">
            {/* Top Zapier AI Flow Card */}
            <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 space-y-3 shadow-2xs">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                <span>Generate a custom flow with Zapier AI</span>
              </div>
              <p className="text-xs text-[var(--tf-text-secondary)]">
                Describe what you want to do with your data
              </p>
              <textarea
                rows={2}
                value={zapierPrompt}
                onChange={(e) => setZapierPrompt(e.target.value)}
                placeholder="E.g. When the typeform is submitted, check if leads exist in Salesforce and send details to Slack"
                className="w-full rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] px-3 py-2 text-xs outline-none resize-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[var(--tf-text-secondary)]">
                  Powered by <strong>zapier</strong> (Coming Soon)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIntegration({
                      name: "Zapier AI Flow",
                      description:
                        "Automated Zapier workflow generation is a Coming Soon placeholder in this assignment build. All responses can be exported directly as CSV in Results.",
                    })
                  }
                  className="px-3.5 py-1.5 rounded-md bg-[var(--tf-bg-elevated)] hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-medium cursor-pointer"
                >
                  Generate flow
                </button>
              </div>
            </div>

            {/* Horizontal Integration Cards */}
            {filtered.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: item.iconBg,
                        color: item.iconFg,
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold">{item.name}</h3>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-xs text-[var(--tf-text-secondary)] leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIntegration({
                        name: item.name,
                        description: `${item.name} (${item.category}) is included as a Typeform UI placeholder ("Coming Soon") per assignment scope. All submissions persist in SQLite and export as CSV under Results.`,
                      })
                    }
                    className="shrink-0 px-4 py-2 rounded-md bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    {item.buttonLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--tf-bg-elevated)] mx-auto flex items-center justify-center">
            <Bell className="w-5 h-5 text-[var(--tf-text-secondary)]" />
          </div>
          <h2 className="text-xl font-semibold">Webhooks — Coming Soon</h2>
          <p className="text-sm text-[var(--tf-text-secondary)] max-w-md mx-auto">
            Receive real-time HTTP POST payloads whenever a respondent submits
            this form. Placeholder section per assignment requirements.
          </p>
          <button
            type="button"
            onClick={() =>
              setSelectedIntegration({
                name: "Webhooks",
                description:
                  "Real-time signed webhook endpoints are mocked as Coming Soon in this build.",
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add a webhook
          </button>
        </div>
      )}

      <ComingSoonModal
        open={Boolean(selectedIntegration)}
        title={`${selectedIntegration?.name || ""} Integration`}
        description={selectedIntegration?.description || ""}
        onClose={() => setSelectedIntegration(null)}
      />
    </div>
  );
}
