"use client";

import React, { useMemo, useState } from "react";
import {
  AlignLeft,
  CheckSquare,
  ChevronDown,
  CreditCard,
  DoorOpen,
  Hash,
  ListChecks,
  Mail,
  Search,
  Sparkles,
  Star,
  Type,
  UploadCloud,
  X,
} from "lucide-react";
import { QuestionType } from "@/types/form";
import { TypeformEndingIcon } from "@/components/layout/TypeformLogo";
import { QUESTION_CATALOG, QuestionTypeMeta } from "./questionCatalog";

interface AddContentModalProps {
  open: boolean;
  onClose: () => void;
  onAddQuestion: (type: QuestionType) => void;
  onSelectWelcome: () => void;
  onAddEnding: () => void;
  onShowPaymentComingSoon: () => void;
}

export function QuestionTypeIcon({
  type,
  className = "w-4 h-4",
}: {
  type: QuestionType;
  className?: string;
}) {
  switch (type) {
    case "short_text":
      return <Type className={className} />;
    case "long_text":
      return <AlignLeft className={className} />;
    case "multiple_choice":
      return <ListChecks className={className} />;
    case "dropdown":
      return <ChevronDown className={className} />;
    case "yes_no":
      return <CheckSquare className={className} />;
    case "rating":
      return <Star className={className} />;
    case "email":
      return <Mail className={className} />;
    case "number":
      return <Hash className={className} />;
    case "file_upload":
      return <UploadCloud className={className} />;
    case "payment":
      return <CreditCard className={className} />;
    default:
      return <Type className={className} />;
  }
}

const CATEGORIES: QuestionTypeMeta["category"][] = [
  "Text",
  "Choice",
  "Rating & ranking",
  "Contact info",
  "Other",
];

export function AddContentModal({
  open,
  onClose,
  onAddQuestion,
  onSelectWelcome,
  onAddEnding,
  onShowPaymentComingSoon,
}: AddContentModalProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return QUESTION_CATALOG;
    return QUESTION_CATALOG.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [search]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[85vh] rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[var(--tf-border)] flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm font-semibold border-b-2 border-[var(--tf-text-primary)] pb-1">
              Add form elements
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--tf-text-secondary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 pt-4 pb-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--tf-text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search form elements"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-sm outline-none focus:border-[var(--tf-text-primary)]"
            />
          </div>
        </div>

        {/* Categorized Grid */}
        <div className="p-6 overflow-y-auto space-y-6">
          {!search.trim() && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[var(--tf-text-secondary)] uppercase tracking-wider">
                Recommended
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {QUESTION_CATALOG.filter((item) =>
                  ["short_text", "multiple_choice", "rating"].includes(
                    item.type
                  )
                ).map((item) => (
                  <button
                    key={`rec-${item.type}`}
                    type="button"
                    onClick={() => {
                      onClose();
                      onAddQuestion(item.type);
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] transition text-left cursor-pointer"
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: item.badgeBg,
                        color: item.badgeText,
                      }}
                    >
                      <QuestionTypeIcon type={item.type} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[var(--tf-text-secondary)] truncate">
                        {item.category}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {CATEGORIES.map((category) => {
              const items = filtered.filter((i) => i.category === category);
              if (items.length === 0) return null;
              return (
                <div key={category} className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[var(--tf-text-secondary)] uppercase tracking-wider">
                    {category}
                  </h3>
                  <div className="space-y-1.5">
                    {items.map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => {
                          onClose();
                          if (item.type === "payment") {
                            onShowPaymentComingSoon();
                          } else {
                            onAddQuestion(item.type);
                          }
                        }}
                        className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-[var(--tf-bg-elevated)] transition text-left cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: item.badgeBg,
                              color: item.badgeText,
                            }}
                          >
                            <QuestionTypeIcon type={item.type} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">
                              {item.label}
                            </p>
                          </div>
                        </div>
                        {item.isPro && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 shrink-0">
                            <Sparkles className="w-2.5 h-2.5" />
                            Soon
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Form Structure Column */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-[var(--tf-text-secondary)] uppercase tracking-wider">
                Form structure
              </h3>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectWelcome();
                  }}
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[var(--tf-bg-elevated)] transition text-left cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#F3F4F6] text-[#374151]">
                    <DoorOpen className="w-4 h-4" />
                  </span>
                  <p className="text-sm font-medium">Welcome Screen</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAddEnding();
                  }}
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[var(--tf-bg-elevated)] transition text-left cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#E4E4E7] text-[#374151]">
                    <TypeformEndingIcon className="w-4 h-4" />
                  </span>
                  <p className="text-sm font-medium">End Screen</p>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
