"use client";

import React, { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  DoorOpen,
  GitBranch,
  GripVertical,
  Mic,
  MoreVertical,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { EndingScreen, Question } from "@/types/form";
import { getQuestionMeta } from "./questionCatalog";
import { QuestionTypeIcon } from "./AddContentModal";
import { TypeformEndingIcon } from "@/components/layout/TypeformLogo";

export type SelectedNode =
  | { kind: "welcome" }
  | { kind: "question"; id: string }
  | { kind: "ending"; id: string };

interface SortableQuestionRowProps {
  question: Question;
  index: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

function SortableQuestionRow({
  question,
  index,
  total,
  selected,
  onSelect,
  onDuplicate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: SortableQuestionRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const meta = getQuestionMeta(question.type);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex items-center gap-2 px-2.5 py-2 rounded-xl border transition ${
        selected
          ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)]"
          : "border-transparent hover:bg-[var(--tf-bg-elevated)]/70"
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="p-0.5 text-[var(--tf-text-secondary)] opacity-40 group-hover:opacity-100 cursor-grab active:cursor-grabbing"
        aria-label="Drag to reorder"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex-1 flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
      >
        <span
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded-md text-[11px] font-semibold shrink-0"
          style={{ backgroundColor: meta.badgeBg, color: meta.badgeText }}
        >
          <QuestionTypeIcon type={question.type} className="w-3 h-3" />
          <span>{index + 1}</span>
        </span>
        <span className="text-xs font-medium truncate text-[var(--tf-text-primary)]">
          {question.title || "Untitled question"}
          {question.required && (
            <span className="text-rose-500 ml-0.5">*</span>
          )}
        </span>
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          className="p-1 rounded opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 text-[var(--tf-text-secondary)] cursor-pointer"
          aria-label="Question actions"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute right-0 mt-1 w-40 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-xl py-1 z-40 text-xs">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => {
                  setMenuOpen(false);
                  onMoveUp();
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[var(--tf-bg-elevated)] disabled:opacity-40 text-left cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>Move up</span>
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={() => {
                  setMenuOpen(false);
                  onMoveDown();
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[var(--tf-bg-elevated)] disabled:opacity-40 text-left cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Move down</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDuplicate();
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[var(--tf-bg-elevated)] text-left cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <div className="my-1 border-t border-[var(--tf-border)]" />
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface QuestionOutlineSidebarProps {
  questions: Question[];
  endings: EndingScreen[];
  selected: SelectedNode;
  onSelect: (node: SelectedNode) => void;
  onReorderQuestions: (newIds: string[]) => void;
  onDuplicateQuestion: (id: string) => void;
  onDeleteQuestion: (id: string) => void;
  onOpenAddModal: () => void;
  onAddEnding: () => void;
  onOpenWorkflow: () => void;
  onAiPrompt?: (prompt: string) => void;
}

export function QuestionOutlineSidebar({
  questions,
  endings,
  selected,
  onSelect,
  onReorderQuestions,
  onDuplicateQuestion,
  onDeleteQuestion,
  onOpenAddModal,
  onAddEnding,
  onOpenWorkflow,
  onAiPrompt,
}: QuestionOutlineSidebarProps) {
  const [aiText, setAiText] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = questions.findIndex((q) => q.id === active.id);
    const newIndex = questions.findIndex((q) => q.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const reordered = arrayMove(questions, oldIndex, newIndex);
    onReorderQuestions(reordered.map((q) => q.id));
  };

  const moveByIndex = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= questions.length) return;
    const reordered = arrayMove(questions, index, target);
    onReorderQuestions(reordered.map((q) => q.id));
  };

  return (
    <aside className="w-full lg:w-64 xl:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--tf-border)] bg-[var(--tf-bg-page)] p-3 flex flex-col justify-between gap-3 overflow-y-auto">
      <div className="space-y-3">
        {/* Universal Mode Pill Card (matching Typeform builder) */}
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3 py-2 flex items-center justify-between text-xs font-medium shadow-xs">
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--tf-text-secondary)]" />
            <span>Universal mode</span>
          </span>
          <span className="text-[10px] text-[var(--tf-text-secondary)]">
            {questions.length} Qs
          </span>
        </div>

        {/* Pages Card (matching 00:32 Typeform outline) */}
        <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3 space-y-2 shadow-xs">
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-xs font-semibold text-[var(--tf-text-primary)]">
              Pages
            </span>
            <button
              type="button"
              onClick={onOpenAddModal}
              title="Add content"
              className="p-1 rounded-md border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Welcome Screen Node (clean row without status badge) */}
          <button
            type="button"
            onClick={() => onSelect({ kind: "welcome" })}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
              selected.kind === "welcome"
                ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)]"
                : "border-transparent hover:bg-[var(--tf-bg-elevated)]/70"
            }`}
          >
            <span className="w-6 h-6 rounded-md bg-[#F3F4F6] text-[#374151] flex items-center justify-center shrink-0">
              <DoorOpen className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-medium truncate">
              Welcome screen
            </span>
          </button>

        {/* Drag-and-drop questions */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={questions.map((q) => q.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {questions.map((q, idx) => (
                <SortableQuestionRow
                  key={q.id}
                  question={q}
                  index={idx}
                  total={questions.length}
                  selected={
                    selected.kind === "question" && selected.id === q.id
                  }
                  onSelect={() => onSelect({ kind: "question", id: q.id })}
                  onDuplicate={() => onDuplicateQuestion(q.id)}
                  onDelete={() => onDeleteQuestion(q.id)}
                  onMoveUp={() => moveByIndex(idx, -1)}
                  onMoveDown={() => moveByIndex(idx, 1)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-dashed border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] text-xs font-medium text-[var(--tf-text-primary)] transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add content</span>
        </button>

        <button
          type="button"
          onClick={onOpenWorkflow}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] hover:bg-[var(--tf-bg-elevated)] text-[11px] font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] transition cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5 text-[var(--tf-ai-accent)]" />
            <span>Personalize with branching</span>
          </span>
          <span>→</span>
        </button>
      </div>

      {/* Endings Card matching Typeform Endings */}
      <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-[var(--tf-text-primary)]">
            Endings
          </span>
          <button
            type="button"
            onClick={onAddEnding}
            title="Add ending screen"
            className="w-7 h-7 rounded-lg border border-[var(--tf-border)] flex items-center justify-center hover:bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1">
          {endings.map((ending, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected =
              selected.kind === "ending" && selected.id === ending.id;
            return (
              <button
                key={ending.id}
                type="button"
                onClick={() => onSelect({ kind: "ending", id: ending.id })}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? "border-[var(--tf-text-primary)] bg-[var(--tf-bg-elevated)]"
                    : "border-transparent hover:bg-[var(--tf-bg-elevated)]/70"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold bg-[#E4E4E7] text-[#374151] dark:bg-[var(--tf-bg-elevated)] dark:text-[var(--tf-text-primary)] shrink-0">
                  <TypeformEndingIcon className="w-3.5 h-3.5" />
                  <span>{letter}</span>
                </span>
                <span className="text-xs font-medium truncate text-[var(--tf-text-secondary)]">
                  {ending.title || "Thanks for sharing!"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      </div>

      {/* Bottom Ask Typeform AI Input Bar */}
      {onAiPrompt && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!aiText.trim()) return;
            onAiPrompt(aiText.trim());
            setAiText("");
          }}
          className="flex items-center gap-2 px-3 py-2 rounded-xl border border-purple-300/70 dark:border-purple-700/60 bg-[var(--tf-bg-surface)] shadow-xs"
        >
          <Mic className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] shrink-0" />
          <input
            type="text"
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            placeholder="Ask Typeform AI"
            className="flex-1 bg-transparent text-xs outline-none min-w-0"
          />
          <button
            type="submit"
            className="text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
            aria-label="Run AI prompt"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      )}
    </aside>
  );
}
