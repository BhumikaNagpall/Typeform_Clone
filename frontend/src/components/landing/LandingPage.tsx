"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  GitBranch,
  Layers,
  Moon,
  Palette,
  Play,
  Sparkles,
  Sun,
  UploadCloud,
} from "lucide-react";
import { TypeformLogo } from "@/components/layout/TypeformLogo";
import { useThemeMode } from "@/components/layout/ThemeModeProvider";

const DEMO_CHOICES = [
  { key: "A", label: "Collect customer feedback & NPS" },
  { key: "B", label: "Qualify leads with logic jumps" },
  { key: "C", label: "Run engaging user research" },
];

export function LandingPage() {
  const { darkMode, toggleDarkMode } = useThemeMode();
  const [selectedChoice, setSelectedChoice] = useState<string>("A");
  const [demoStep, setDemoStep] = useState<0 | 1>(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#261E29] text-white selection:bg-purple-400 selection:text-[#191919]">
      {/* Top Marketing Navbar (matching typeform.com) */}
      <header className="sticky top-0 z-40 bg-[#261E29]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 text-white">
              <TypeformLogo className="h-5" />
              <span className="text-lg font-bold tracking-tight">Typeform</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm text-white/80">
              <a href="#features" className="hover:text-white transition">
                Products
              </a>
              <a href="#builder-showcase" className="hover:text-white transition">
                Form Builder
              </a>
              <a href="#templates" className="hover:text-white transition">
                Templates
              </a>
              <Link href="/workspace" className="hover:text-white transition">
                Workspace
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-2 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
              aria-label="Toggle workspace dark mode"
              title="Toggle workspace theme"
            >
              {darkMode ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <Link
              href="/workspace"
              className="hidden sm:inline-flex text-sm font-medium text-white/90 hover:text-white px-3 py-1.5"
            >
              Log in
            </Link>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white text-[#191919] text-sm font-semibold hover:bg-neutral-100 transition shadow-sm"
            >
              <span>Get started—it&apos;s free</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Deep Plum-Charcoal #261E29 + Editorial Serif Headline) */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 px-5 sm:px-8">
        <div
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full opacity-25 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(192,132,252,0.45) 0%, rgba(38,30,41,0) 70%)",
          }}
        />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold tracking-wider uppercase text-pink-200">
              <Sparkles className="w-3.5 h-3.5 text-purple-300" />
              <span>Forms &amp; Conversational Workflows</span>
            </div>

            <h1
              className="text-4xl sm:text-6xl font-normal leading-[1.08] tracking-tight text-white"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Make forms worth filling out
            </h1>

            <p className="text-lg sm:text-xl text-purple-100/80 leading-relaxed max-w-xl">
              Build sleek, one-question-at-a-time forms with drag-and-drop
              control, conditional logic jumps, custom themes, and real-time
              response analytics.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-[#191919] text-sm sm:text-base font-semibold hover:bg-neutral-100 transition shadow-lg"
              >
                <span>Open Creator Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/f/product-feedback-nps-survey"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/30 text-white text-sm sm:text-base font-medium hover:bg-white/10 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Try live respondent demo</span>
              </Link>
            </div>

            <p className="text-xs text-purple-200/70">
              No login required to fill published forms • Full SQLite
              persistence
            </p>
          </div>

          {/* Right Interactive Live Form Card Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-white/15 bg-[#322736] shadow-2xl overflow-hidden">
              <div className="h-1 bg-white/10">
                <div
                  className="h-full bg-purple-300 transition-all duration-300"
                  style={{ width: demoStep === 0 ? "50%" : "100%" }}
                />
              </div>

              <div className="p-7 sm:p-10 space-y-5">
                {demoStep === 0 ? (
                  <>
                    <div className="flex items-start gap-2.5">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-purple-200 mt-1">
                        1 <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <h2 className="text-xl sm:text-2xl font-medium text-white">
                          What do you want to build with Typeform?
                        </h2>
                        <p className="text-sm text-purple-100/70 mt-1">
                          Click an option below to preview the conversational
                          experience.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {DEMO_CHOICES.map((c) => {
                        const active = selectedChoice === c.key;
                        return (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => setSelectedChoice(c.key)}
                            className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border text-left transition cursor-pointer ${
                              active
                                ? "bg-white/20 border-white text-white"
                                : "bg-white/5 border-white/20 text-purple-100 hover:bg-white/10"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-6 h-6 rounded text-xs font-bold flex items-center justify-center border ${
                                  active
                                    ? "bg-white text-[#261E29] border-white"
                                    : "border-white/50 text-white"
                                }`}
                              >
                                {c.key}
                              </span>
                              <span className="text-sm sm:text-base font-medium">
                                {c.label}
                              </span>
                            </div>
                            {active && <Check className="w-4 h-4" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setDemoStep(1)}
                        className="px-5 py-2.5 rounded-md bg-white text-[#261E29] text-sm font-semibold hover:bg-neutral-100 cursor-pointer"
                      >
                        OK ✓
                      </button>
                      <span className="text-xs text-purple-200/75">
                        interactive preview
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="py-6 space-y-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center">
                      <Check className="w-5 h-5" />
                    </div>
                    <h3 className="text-2xl font-semibold text-white">
                      Ready to build yours?
                    </h3>
                    <p className="text-sm text-purple-100/80">
                      Jump straight into your workspace with pre-seeded surveys,
                      drag-and-drop editing, conditional logic, and analytics.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <Link
                        href="/workspace"
                        className="px-5 py-2.5 rounded-full bg-white text-[#261E29] text-sm font-semibold hover:bg-neutral-100"
                      >
                        Launch Workspace →
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDemoStep(0)}
                        className="px-4 py-2.5 rounded-full border border-white/25 text-xs font-medium hover:bg-white/10 cursor-pointer"
                      >
                        Replay card
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Light Feature Showcase Section (matching typeform.com/forms) */}
      <section
        id="features"
        className="bg-[#FAFAFA] text-[#262627] py-20 px-5 sm:px-8 border-t border-black/5"
      >
        <div className="max-w-7xl mx-auto space-y-14">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#026451]">
              Everything in one platform
            </p>
            <h2
              className="text-3xl sm:text-5xl font-normal tracking-tight"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Built to look and feel like Typeform—end to end
            </h2>
          </div>

          <div
            id="builder-showcase"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {[
              {
                icon: Layers,
                bg: "#DBEAFE",
                fg: "#1E40AF",
                title: "3-Pane WYSIWYG Builder",
                desc: "Drag-and-drop question ordering, inline canvas editing, Desktop & Mobile live preview, and Welcome/Ending screens.",
              },
              {
                icon: GitBranch,
                bg: "#EDE9FE",
                fg: "#5B21B6",
                title: "Conditional Logic Jumps",
                desc: "Route respondents dynamically to specific questions or endings based on their answers, with full Back history support.",
              },
              {
                icon: Palette,
                bg: "#FCE7F3",
                fg: "#9D174D",
                title: "Custom Themes & Dark Mode",
                desc: "9 Typeform presets plus custom colors, fonts, gradients, corner radii, and workspace dark mode.",
              },
              {
                icon: BarChart3,
                bg: "#D1FAE5",
                fg: "#065F46",
                title: "Analytics, Funnel & CSV",
                desc: "Track views, starts, partial drop-offs, completion rate, question summaries, file uploads, and export CSV.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-3 shadow-xs"
                >
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: feat.bg, color: feat.fg }}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-base font-semibold">{feat.title}</h3>
                  <p className="text-sm text-[#6B7280] leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Seeded Live Demos & Templates Strip */}
          <div
            id="templates"
            className="rounded-3xl border border-[#E5E5E5] bg-white p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
          >
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#026451] uppercase tracking-wider">
                <UploadCloud className="w-4 h-4" />
                <span>Pre-seeded Live Forms Ready</span>
              </div>
              <h3 className="text-2xl font-semibold">
                Explore seeded forms, responses, and branching logic immediately
              </h3>
              <p className="text-sm text-[#6B7280]">
                Try the live public respondent experience with zero login, or
                open the Creator Workspace to edit, theme, and inspect analytics.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/f/product-feedback-nps-survey"
                className="px-5 py-2.5 rounded-full border border-[#262627] text-sm font-semibold hover:bg-neutral-100 transition"
              >
                Product Feedback Demo
              </Link>
              <Link
                href="/f/saas-onboarding-lead-qualification"
                className="px-5 py-2.5 rounded-full border border-[#262627] text-sm font-semibold hover:bg-neutral-100 transition"
              >
                SaaS Onboarding Demo
              </Link>
              <Link
                href="/workspace"
                className="px-6 py-2.5 rounded-full bg-[#262627] text-white text-sm font-semibold hover:bg-[#191919] transition"
              >
                Go to Workspace →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#261E29] text-white/70 py-10 px-5 sm:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-white">
            <TypeformLogo className="h-4" />
            <span className="font-semibold">Typeform Builder Clone</span>
          </div>
          <p>Next.js (TypeScript) • Python Django + DRF • SQLite</p>
          <div className="flex items-center gap-4">
            <Link href="/workspace" className="hover:text-white">
              Workspace
            </Link>
            <Link
              href="/f/product-feedback-nps-survey"
              className="hover:text-white"
            >
              Live Survey
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
