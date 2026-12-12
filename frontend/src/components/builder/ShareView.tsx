"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Code2,
  ExternalLink,
  Gem,
  Link2,
  Mail,
  Mic,
  Pencil,
  QrCode,
  Send,
  Share2,
  X,
} from "lucide-react";
import { FormDetail } from "@/types/form";
import { api } from "@/lib/api";
import { useToast } from "@/components/layout/ToastProvider";
import { TypeformLogo } from "@/components/layout/TypeformLogo";

interface ShareViewProps {
  form: FormDetail;
  onFormUpdated: (updated: FormDetail) => void;
}

const emptySubscribe = () => () => {};

/** Deterministic SVG QR-like share graphic seeded from form slug */
function PseudoQrSvg({ seed }: { seed: string }) {
  const cells: boolean[] = [];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      const inCorner =
        (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5);
      if (inCorner) {
        cells.push(true);
      } else {
        h ^= y * 31 + x * 17;
        h = Math.imul(h, 16777619);
        cells.push((h & 1) === 1);
      }
    }
  }
  return (
    <svg viewBox="0 0 90 90" className="w-36 h-36 bg-white p-2 rounded-lg border border-[var(--tf-border)]">
      {cells.map((on, idx) => {
        if (!on) return null;
        const x = (idx % 9) * 10;
        const y = Math.floor(idx / 9) * 10;
        return (
          <rect
            key={idx}
            x={x + 1}
            y={y + 1}
            width="8"
            height="8"
            rx="1"
            fill="#262627"
          />
        );
      })}
    </svg>
  );
}

export function ShareView({ form, onFormUpdated }: ShareViewProps) {
  const { showToast } = useToast();
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "http://localhost:3000"
  );

  const [editingSlug, setEditingSlug] = useState(false);
  const [slugDraft, setSlugDraft] = useState(form.slug);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);

  const [customizingPreview, setCustomizingPreview] = useState(false);
  const [previewTitleDraft, setPreviewTitleDraft] = useState(form.title);
  const [previewDescDraft, setPreviewDescDraft] = useState(
    form.welcome_screen.description || ""
  );

  const [activeModal, setActiveModal] = useState<
    null | "website" | "email" | "qr" | "other"
  >(null);
  const [aiShareInput, setAiShareInput] = useState("");

  const publicUrl = `${origin}/f/${form.slug}`;
  const displayDomain = origin.replace(/^https?:\/\//, "");
  const iframeSnippet = `<div data-tf-live="${form.slug}"></div>\n<iframe src="${publicUrl}" width="100%" height="600" style="border:0;border-radius:12px;" title="${form.title}"></iframe>`;
  const emailSnippet = `<table role="presentation" style="width:100%;max-width:520px;border:1px solid #e5e5e6;border-radius:12px;padding:24px;font-family:Inter,sans-serif;">\n  <tr><td><h2 style="margin:0 0 8px;color:#262627;">${form.title}</h2><p style="margin:0 0 16px;color:#52525b;">${
    form.welcome_screen.description || "Share your feedback in under a minute."
  }</p><a href="${publicUrl}" style="display:inline-block;background:#262627;color:#ffffff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;">Start form</a></td></tr>\n</table>`;

  const handleTogglePublish = async () => {
    const nextStatus = form.status === "published" ? "draft" : "published";
    setTogglingPublish(true);
    try {
      const updated = await api.publishForm(form.id, nextStatus);
      onFormUpdated(updated);
      showToast(
        nextStatus === "published"
          ? "Form published! Your share link is live."
          : "Form unpublished (moved to draft)."
      );
    } catch {
      showToast("Failed to update publish status", "error");
    } finally {
      setTogglingPublish(false);
    }
  };

  const handleSaveSlug = async () => {
    const cleaned = slugDraft
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (!cleaned || cleaned === form.slug) {
      setSlugDraft(form.slug);
      setEditingSlug(false);
      return;
    }
    try {
      const updated = await api.updateForm(form.id, { slug: cleaned });
      onFormUpdated(updated);
      setSlugDraft(updated.slug);
      setEditingSlug(false);
      showToast("Share URL updated");
    } catch {
      setSlugDraft(form.slug);
      setEditingSlug(false);
      showToast("Slug is already in use or invalid", "error");
    }
  };

  const handleSaveLinkPreview = async () => {
    try {
      const updated = await api.updateForm(form.id, {
        title: previewTitleDraft.trim() || form.title,
        welcome_screen: {
          ...form.welcome_screen,
          description: previewDescDraft,
        },
      });
      onFormUpdated(updated);
      setCustomizingPreview(false);
      showToast("Link preview updated");
    } catch {
      showToast("Failed to update link preview", "error");
    }
  };

  const copyText = async (text: string, kind: "link" | "embed") => {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === "link") {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedEmbed(true);
        setTimeout(() => setCopiedEmbed(false), 2000);
      }
      showToast("Copied to clipboard");
    } catch {
      showToast("Copy failed", "error");
    }
  };

  return (
    <div className="relative flex-1 overflow-y-auto bg-[var(--tf-bg-page)] px-5 py-10 sm:py-14">
      <div className="max-w-[600px] mx-auto space-y-8">
        {/* Heading + Subtle Draft Pill matching Image 3 */}
        <div className="text-center space-y-3">
          <h2 className="text-2xl font-normal tracking-tight text-[var(--tf-text-primary)]">
            Choose how you&apos;d like to share your form
          </h2>
          {form.status !== "published" && (
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs">
              <span className="text-[var(--tf-text-secondary)]">
                This form is a <strong>Draft</strong> — publish to make the link live
              </span>
              <button
                type="button"
                disabled={togglingPublish}
                onClick={handleTogglePublish}
                className="px-2.5 py-0.5 rounded-md bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] font-medium hover:opacity-90 cursor-pointer"
              >
                {togglingPublish ? "Publishing..." : "Publish"}
              </button>
            </div>
          )}
        </div>

        {/* Main Share Card matching Image 3 */}
        <div className="rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-5 space-y-5 shadow-[0_2px_10px_rgba(0,0,0,0.03)]">
          {/* Top Link Row: [Copy link] [url + Edit] [QR] */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => copyText(publicUrl, "link")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] hover:opacity-90 transition cursor-pointer shrink-0"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Copy link</span>
                </>
              )}
            </button>

            <div className="flex-1 flex items-center justify-between gap-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] px-3 py-2 text-sm min-w-0">
              {editingSlug ? (
                <div className="flex-1 flex items-center gap-1 min-w-0">
                  <span className="text-xs text-[var(--tf-text-secondary)] shrink-0">
                    {origin}/f/
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={slugDraft}
                    onChange={(e) => setSlugDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveSlug();
                      if (e.key === "Escape") {
                        setSlugDraft(form.slug);
                        setEditingSlug(false);
                      }
                    }}
                    className="flex-1 bg-transparent text-sm font-medium outline-none min-w-0"
                    aria-label="Edit form slug"
                  />
                  <button
                    type="button"
                    onClick={handleSaveSlug}
                    className="px-2 py-0.5 rounded bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <>
                  <span className="truncate text-[var(--tf-text-secondary)]">
                    {publicUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugDraft(form.slug);
                      setEditingSlug(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveModal("qr")}
              title="Show QR code"
              aria-label="Show QR code"
              className="p-2 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer shrink-0"
            >
              <QrCode className="w-4 h-4" />
            </button>

            <Link
              href={form.status === "published" ? `/f/${form.slug}` : `/preview/${form.id}`}
              target="_blank"
              title={form.status === "published" ? "Open live form" : "Preview form"}
              aria-label={form.status === "published" ? "Open live form" : "Preview form"}
              className="p-2 rounded-lg text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] hover:bg-[var(--tf-bg-elevated)] shrink-0"
            >
              <ExternalLink className="w-4 h-4" />
            </Link>
          </div>

          {/* Link preview Section matching Image 3 */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--tf-text-secondary)] font-medium">
                Link preview
              </span>
              <button
                type="button"
                onClick={() => {
                  setPreviewTitleDraft(form.title);
                  setPreviewDescDraft(form.welcome_screen.description || "");
                  setCustomizingPreview((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 text-[var(--tf-text-primary)] hover:opacity-80 font-medium cursor-pointer"
              >
                <span>Customize</span>
                <ChevronDown className="w-3.5 h-3.5" />
                <Gem className="w-3.5 h-3.5 text-[#059669]" />
              </button>
            </div>

            {customizingPreview && (
              <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] p-3.5 space-y-2.5">
                <input
                  type="text"
                  value={previewTitleDraft}
                  onChange={(e) => setPreviewTitleDraft(e.target.value)}
                  placeholder="Share card title"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs outline-none"
                />
                <input
                  type="text"
                  value={previewDescDraft}
                  onChange={(e) => setPreviewDescDraft(e.target.value)}
                  placeholder="Share card description"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] text-xs outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomizingPreview(false)}
                    className="px-2.5 py-1 rounded-md border border-[var(--tf-border)] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveLinkPreview}
                    className="px-3 py-1 rounded-md bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium cursor-pointer"
                  >
                    Save preview
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-3 flex items-center gap-4">
              <div className="w-36 h-20 rounded-lg bg-[#F4F4F5] dark:bg-[var(--tf-bg-elevated)] flex items-center justify-center shrink-0">
                <div className="inline-flex items-center gap-1.5 text-[var(--tf-text-primary)]">
                  <TypeformLogo className="h-4" />
                  <span className="text-sm font-semibold tracking-tight">
                    Typeform
                  </span>
                </div>
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium truncate text-[var(--tf-text-primary)]">
                  {form.title}
                </p>
                <p className="text-xs text-[var(--tf-text-secondary)] truncate">
                  {form.welcome_screen.description ||
                    "Turn data collection into an experience with Typeform. Create beautiful online forms..."}
                </p>
                <p className="text-[11px] text-[var(--tf-text-secondary)]">
                  {displayDomain}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Embed form Section matching Image 3 */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[var(--tf-text-primary)]">
            Embed form
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* On your website card */}
            <button
              type="button"
              onClick={() => setActiveModal("website")}
              className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-2.5 flex items-center gap-3.5 text-left hover:border-[var(--tf-text-primary)]/40 hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-28 h-16 rounded-lg bg-[#C986DB] p-2 flex items-center justify-center shrink-0 overflow-hidden">
                <div className="w-full h-full rounded bg-white shadow-xs p-1.5 flex items-center justify-between gap-1.5">
                  <div className="space-y-1 flex-1">
                    <div className="h-1.5 w-8 rounded-full bg-neutral-300" />
                    <div className="h-1 w-6 rounded-full bg-neutral-200" />
                    <div className="h-2.5 w-6 rounded bg-[#C986DB]/70 mt-1" />
                  </div>
                  <div className="w-7 h-9 rounded bg-neutral-200 shrink-0" />
                </div>
              </div>
              <span className="text-sm font-medium text-[var(--tf-text-primary)]">
                On your website
              </span>
            </button>

            {/* In your email card */}
            <button
              type="button"
              onClick={() => setActiveModal("email")}
              className="rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-2.5 flex items-center gap-3.5 text-left hover:border-[var(--tf-text-primary)]/40 hover:shadow-xs transition cursor-pointer"
            >
              <div className="w-28 h-16 rounded-lg bg-[#AED8F7] p-2 flex items-center justify-center shrink-0 overflow-hidden">
                <div className="w-full h-full rounded bg-white shadow-xs p-1.5 flex flex-col justify-between">
                  <div className="h-1.5 w-10 rounded-full bg-neutral-200" />
                  <div className="flex-1 mt-1 rounded bg-[#6BB0EA]/60 flex items-center justify-center">
                    <div className="w-4 h-4 rounded-full bg-white/80" />
                  </div>
                </div>
              </div>
              <span className="text-sm font-medium text-[var(--tf-text-primary)]">
                In your email
              </span>
            </button>
          </div>
        </div>

        {/* Explore other ways to share */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setActiveModal("other")}
            className="px-4 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] hover:bg-[var(--tf-bg-elevated)] text-xs font-medium text-[var(--tf-text-primary)] transition cursor-pointer"
          >
            Explore other ways to share
          </button>
        </div>
      </div>

      {/* Bottom-left Floating Ask Typeform AI Pill matching Image 3 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!aiShareInput.trim()) return;
          copyText(publicUrl, "link");
          setAiShareInput("");
        }}
        className="hidden lg:flex fixed bottom-5 left-5 z-20 w-56 items-center gap-2 px-3 py-2 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] shadow-md"
      >
        <Mic className="w-3.5 h-3.5 text-[var(--tf-text-secondary)] shrink-0" />
        <input
          type="text"
          value={aiShareInput}
          onChange={(e) => setAiShareInput(e.target.value)}
          placeholder="Ask Typeform AI"
          className="flex-1 bg-transparent text-xs outline-none min-w-0"
        />
        <button
          type="submit"
          className="text-[var(--tf-text-secondary)] hover:text-[var(--tf-text-primary)] cursor-pointer"
          aria-label="Ask Typeform AI"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Modals for Website Embed, Email Embed, QR Code & Other Channels */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {activeModal === "website" && <Code2 className="w-4 h-4" />}
                {activeModal === "email" && <Mail className="w-4 h-4" />}
                {activeModal === "qr" && <QrCode className="w-4 h-4" />}
                {activeModal === "other" && <Share2 className="w-4 h-4" />}
                <h4 className="text-base font-semibold">
                  {activeModal === "website"
                    ? "Embed on your website"
                    : activeModal === "email"
                    ? "Embed in your email"
                    : activeModal === "qr"
                    ? "QR Code for this form"
                    : "Other ways to share"}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === "website" && (
              <div className="space-y-3">
                <p className="text-xs text-[var(--tf-text-secondary)]">
                  Paste this responsive iframe snippet into your HTML or CMS
                  page to embed the conversational flow directly.
                </p>
                <pre className="p-3 rounded-xl bg-[var(--tf-bg-page)] border border-[var(--tf-border)] text-[11px] font-mono overflow-x-auto text-[var(--tf-text-secondary)]">
                  {iframeSnippet}
                </pre>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(iframeSnippet, "embed")}
                    className="px-4 py-2 rounded-lg bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium cursor-pointer"
                  >
                    {copiedEmbed ? "Copied!" : "Copy embed code"}
                  </button>
                </div>
              </div>
            )}

            {activeModal === "email" && (
              <div className="space-y-3">
                <p className="text-xs text-[var(--tf-text-secondary)]">
                  Drop this clean email CTA block into newsletters or campaigns
                  to launch your conversational Typeform in one click.
                </p>
                <pre className="p-3 rounded-xl bg-[var(--tf-bg-page)] border border-[var(--tf-border)] text-[11px] font-mono overflow-x-auto text-[var(--tf-text-secondary)]">
                  {emailSnippet}
                </pre>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(emailSnippet, "embed")}
                    className="px-4 py-2 rounded-lg bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium cursor-pointer"
                  >
                    {copiedEmbed ? "Copied!" : "Copy email HTML"}
                  </button>
                </div>
              </div>
            )}

            {activeModal === "qr" && (
              <div className="flex flex-col items-center gap-3 py-2 text-center">
                <PseudoQrSvg seed={form.slug} />
                <p className="text-xs text-[var(--tf-text-secondary)]">
                  Scan or share link:{" "}
                  <span className="font-mono text-[var(--tf-text-primary)]">
                    /f/{form.slug}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => copyText(publicUrl, "link")}
                  className="px-4 py-2 rounded-lg bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-medium cursor-pointer"
                >
                  Copy direct URL
                </button>
              </div>
            )}

            {activeModal === "other" && (
              <div className="space-y-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => copyText(publicUrl, "link")}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                >
                  <span className="font-medium">Copy direct public link</span>
                  <Link2 className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal("website")}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                >
                  <span className="font-medium">Full-page / inline website embed</span>
                  <Code2 className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal("qr")}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                >
                  <span className="font-medium">Printable QR code card</span>
                  <QrCode className="w-4 h-4 text-[var(--tf-text-secondary)]" />
                </button>
                <button
                  type="button"
                  disabled={togglingPublish}
                  onClick={handleTogglePublish}
                  className="w-full flex items-center justify-between p-3 rounded-xl border border-[var(--tf-border)] hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
                >
                  <span className="font-medium">
                    {form.status === "published"
                      ? "Unpublish form (switch to Draft)"
                      : "Publish form now"}
                  </span>
                  <span className="text-[var(--tf-text-secondary)]">
                    {form.status === "published" ? "Live" : "Draft"}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
