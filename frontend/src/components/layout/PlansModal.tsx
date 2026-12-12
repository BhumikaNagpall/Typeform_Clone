"use client";

import React, { useState } from "react";
import { Check, HelpCircle, X } from "lucide-react";
import { useToast } from "./ToastProvider";

interface PlansModalProps {
  open: boolean;
  onClose: () => void;
}

interface PlanDef {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyMonthlyPrice: number;
  description: string;
  seats: number;
  responses: string;
  headerNote: string;
  features: string[];
}

const PLANS: PlanDef[] = [
  {
    id: "basic",
    name: "Basic",
    monthlyPrice: 29,
    yearlyMonthlyPrice: 28,
    description: "For individuals building fast, intuitive forms.",
    seats: 1,
    responses: "100/mo",
    headerNote: "Features you'll love:",
    features: [
      "AI-assisted form creation",
      "Collect partial responses",
      "Accept one-time and recurring payments",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    monthlyPrice: 59,
    yearlyMonthlyPrice: 56,
    description: "For freelancers and educators creating beautiful forms.",
    seats: 3,
    responses: "1,000/mo",
    headerNote: "Everything in Basic, and:",
    features: [
      "Remove Typeform branding",
      "Premium themes and logos",
      "Create custom links",
    ],
  },
  {
    id: "business",
    name: "Business",
    monthlyPrice: 99,
    yearlyMonthlyPrice: 91,
    description: "For teams building more powerful forms and connecting data.",
    seats: 5,
    responses: "10,000/mo",
    headerNote: "Everything in Plus, and:",
    features: [
      "Reach global audiences with multi-language forms",
      "Schedule meetings with Google Calendar",
      "Integrate with Salesforce, HubSpot, and more",
    ],
  },
  {
    id: "business-pro",
    name: "Business Pro",
    monthlyPrice: 159,
    yearlyMonthlyPrice: 140,
    description: "For teams doing advanced lead gen, enrichment, and scoring.",
    seats: 5,
    responses: "10,000/mo",
    headerNote: "Everything in Business, and:",
    features: [
      "Lead enrichment (500/mo)",
      "Video questions & answers",
      "Ask follow-up questions",
    ],
  },
  {
    id: "growth-flow",
    name: "Growth Flow",
    monthlyPrice: 299,
    yearlyMonthlyPrice: 266,
    description: "For going beyond lead gen with automated payments and workflows.",
    seats: 5,
    responses: "10,000/mo",
    headerNote: "Everything in Business Pro, and:",
    features: [
      "AI-powered lead enrichment (1.5k/mo)",
      "Video questions (50k/mo)",
      "Priority workspace support",
    ],
  },
];

export function PlansModal({ open, onClose }: PlansModalProps) {
  const { showToast } = useToast();
  const [selectedPlanId, setSelectedPlanId] = useState("business");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [responsesPerMonth, setResponsesPerMonth] = useState("10,000");

  if (!open) return null;

  const selectedPlan =
    PLANS.find((p) => p.id === selectedPlanId) || PLANS[2];
  const unitPrice =
    billingCycle === "yearly"
      ? selectedPlan.yearlyMonthlyPrice
      : selectedPlan.monthlyPrice;
  const yearlyGross = selectedPlan.monthlyPrice * 12;
  const yearlyDue = selectedPlan.yearlyMonthlyPrice * 12;
  const discount = yearlyGross - yearlyDue;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl rounded-2xl border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-[var(--tf-text-primary)] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Checkout Stepper Header matching Image 2 */}
        <div className="h-12 px-5 border-b border-[var(--tf-border)] bg-[var(--tf-bg-surface)] flex items-center justify-between shrink-0 text-xs">
          <div className="flex items-center gap-5 overflow-x-auto">
            {[
              { num: 1, label: "Choose a plan", active: true },
              { num: 2, label: "Choose add-ons", active: false },
              { num: 3, label: "Billing and payment", active: false },
              { num: 4, label: "Confirmation", active: false },
            ].map((step) => (
              <span
                key={step.num}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                  step.active
                    ? "font-semibold text-[var(--tf-text-primary)]"
                    : "text-[var(--tf-text-secondary)]"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center ${
                    step.active
                      ? "bg-[#262627] text-white dark:bg-white dark:text-[#191919]"
                      : "bg-[var(--tf-bg-elevated)] text-[var(--tf-text-secondary)]"
                  }`}
                >
                  {step.num}
                </span>
                <span>{step.label}</span>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--tf-bg-elevated)] cursor-pointer"
            aria-label="Close plans"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Body: Plan Cards + Right Summary */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-9 space-y-5">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-tight">
                Plans that grow with you
              </h2>
              <p className="text-xs text-[var(--tf-text-secondary)]">
                All core features, themes, logic jumps, and CSV exports are
                unlocked locally in your SQLite workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {PLANS.map((plan) => {
                const isSelected = plan.id === selectedPlanId;
                const price =
                  billingCycle === "yearly"
                    ? plan.yearlyMonthlyPrice
                    : plan.monthlyPrice;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`rounded-xl p-4 text-left flex flex-col justify-between gap-4 border transition cursor-pointer bg-[var(--tf-bg-surface)] ${
                      isSelected
                        ? "border-2 border-[var(--tf-text-primary)] shadow-md"
                        : "border-[var(--tf-border)] hover:border-neutral-400"
                    }`}
                  >
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-semibold">{plan.name}</p>
                        <p className="text-xl font-semibold mt-1">
                          {price} USD{" "}
                          <span className="text-xs font-normal text-[var(--tf-text-secondary)]">
                            /mo
                          </span>
                        </p>
                        <p className="text-[11px] text-[var(--tf-text-secondary)]">
                          {billingCycle === "yearly"
                            ? "Billed yearly"
                            : "Billed monthly"}
                        </p>
                      </div>

                      <p className="text-[11px] text-[var(--tf-text-secondary)] leading-relaxed min-h-[42px]">
                        {plan.description}
                      </p>

                      <div className="space-y-1 pt-2 border-t border-[var(--tf-border)] text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-[var(--tf-text-secondary)]">
                            Seats
                          </span>
                          <span className="font-semibold">{plan.seats}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[var(--tf-text-secondary)]">
                            Responses
                          </span>
                          <span className="font-semibold">{plan.responses}</span>
                        </div>
                        <p className="font-medium pt-0.5">Unlimited forms</p>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[var(--tf-border)] text-[11px]">
                        <p className="font-semibold">{plan.headerNote}</p>
                        {plan.features.map((feat) => (
                          <div
                            key={feat}
                            className="flex items-start gap-1.5 text-[var(--tf-text-secondary)]"
                          >
                            <Check className="w-3 h-3 text-[var(--tf-text-primary)] shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Summary Card matching Image 2 */}
          <div className="xl:col-span-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-bg-surface)] p-4 flex flex-col justify-between gap-4 h-fit">
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 rounded-lg bg-[var(--tf-bg-elevated)] p-1 font-medium">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`py-1.5 rounded-md cursor-pointer transition ${
                    billingCycle === "monthly"
                      ? "bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-xs"
                      : "text-[var(--tf-text-secondary)]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("yearly")}
                  className={`py-1.5 rounded-md cursor-pointer transition ${
                    billingCycle === "yearly"
                      ? "bg-[var(--tf-bg-surface)] text-[var(--tf-text-primary)] shadow-xs"
                      : "text-[var(--tf-text-secondary)]"
                  }`}
                >
                  Yearly{" "}
                  <span className="text-[10px] px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 ml-0.5">
                    -30%
                  </span>
                </button>
              </div>

              <div className="space-y-2">
                <p className="font-semibold">
                  1. Your new {selectedPlan.name} plan
                </p>
                <label className="flex items-center gap-1 text-[11px] text-[var(--tf-text-secondary)]">
                  <span>Responses per month</span>
                  <HelpCircle className="w-3 h-3" />
                </label>
                <select
                  value={responsesPerMonth}
                  onChange={(e) => setResponsesPerMonth(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[var(--tf-border)] bg-[var(--tf-bg-page)] text-xs outline-none"
                >
                  <option value="100">100</option>
                  <option value="1,000">1,000</option>
                  <option value="10,000">10,000</option>
                  <option value="50,000">50,000</option>
                </select>
              </div>

              <div className="pt-3 border-t border-[var(--tf-border)] space-y-2">
                <div className="flex justify-between">
                  <span className="font-medium">{selectedPlan.name}</span>
                  <span>
                    {billingCycle === "yearly"
                      ? `${yearlyGross.toLocaleString()} USD`
                      : `${unitPrice} USD`}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--tf-text-secondary)]">
                  <span>{responsesPerMonth} responses/mo</span>
                  <span>+0 USD</span>
                </div>
                {billingCycle === "yearly" && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Yearly savings</span>
                    <span>-{discount} USD</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-sm pt-2 border-t border-[var(--tf-border)]">
                  <span>Due today (Demo)</span>
                  <span>
                    {billingCycle === "yearly"
                      ? `${yearlyDue.toLocaleString()} USD`
                      : `${unitPrice} USD`}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                showToast(
                  `${selectedPlan.name} preview selected — all features remain unlocked in local demo mode.`
                );
                onClose();
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-[var(--tf-btn-primary)] text-[var(--tf-btn-primary-text)] text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              Continue with {selectedPlan.name}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
