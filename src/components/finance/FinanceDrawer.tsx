"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Calculator,
  Flame,
  Landmark,
  Percent,
  PiggyBank,
  Receipt,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import {
  calculateBudgetPlanner,
  calculateCagrGoal,
  calculateCompoundSip,
  calculateFdRd,
  calculateGovtScheme,
  calculateLoanEmi,
  calculateRetirementFire,
  calculateTaxEstimator,
} from "@/lib/finance";
import { FinanceWidget } from "@/components/finance/FinanceWidget";
import type {
  CurrencyCode,
  FinanceToolResult,
  FinanceToolType,
} from "@/types/chat";

interface FinanceDrawerProps {
  isOpen: boolean;
  activeTool: FinanceToolType;
  onSelectTool: (tool: FinanceToolType) => void;
  onClose: () => void;
  defaultCurrency: CurrencyCode;
  onSendToChat: (prompt: string, result: FinanceToolResult) => void;
}

const TOOL_TABS: Array<{
  id: FinanceToolType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "govt_scheme", label: "Govt Schemes", icon: Building2 },
  { id: "compound_sip", label: "SIP & Compound", icon: TrendingUp },
  { id: "loan_emi", label: "Loan EMI", icon: Landmark },
  { id: "fd_rd", label: "FD & RD", icon: Percent },
  { id: "tax_estimator", label: "Income Tax", icon: Receipt },
  { id: "retirement_fire", label: "FIRE & Retire", icon: Flame },
  { id: "budget_planner", label: "50/30/20 Budget", icon: PiggyBank },
  { id: "cagr_goal", label: "CAGR & Goal", icon: Target },
];

export function FinanceDrawer({
  isOpen,
  activeTool,
  onSelectTool,
  onClose,
  defaultCurrency,
  onSendToChat,
}: FinanceDrawerProps) {
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);

  const presetResult = useMemo<FinanceToolResult>(() => {
    switch (activeTool) {
      case "govt_scheme":
        return calculateGovtScheme({
          scheme: "ppf",
          contributionAmount: currency === "INR" ? 150000 : 2000,
          annualRate: 7.1,
          tenureYears: 15,
          currency,
        });
      case "compound_sip":
        return calculateCompoundSip({
          initialAmount: currency === "INR" ? 100000 : 5000,
          monthlyContribution: currency === "INR" ? 15000 : 500,
          annualReturnRate: 12,
          years: 15,
          inflationRate: currency === "INR" ? 6 : 3,
          currency,
        });
      case "loan_emi":
        return calculateLoanEmi({
          principal: currency === "INR" ? 3000000 : 250000,
          annualInterestRate: 8.5,
          tenureYears: 20,
          currency,
        });
      case "fd_rd":
        return calculateFdRd({
          mode: "fd",
          amount: currency === "INR" ? 500000 : 25000,
          annualRate: currency === "INR" ? 7.25 : 4.75,
          tenureMonths: 36,
          compounding: "quarterly",
          seniorCitizen: false,
          currency,
        });
      case "tax_estimator":
        return calculateTaxEstimator({
          annualIncome: currency === "INR" ? 1500000 : 95000,
          currency,
        });
      case "retirement_fire":
        return calculateRetirementFire({
          currentAge: 30,
          retirementAge: 50,
          monthlyExpense: currency === "INR" ? 60000 : 4000,
          currentSavings: currency === "INR" ? 1000000 : 50000,
          monthlySavings: currency === "INR" ? 40000 : 1500,
          expectedReturn: 11,
          inflationRate: currency === "INR" ? 6 : 3,
          currency,
        });
      case "budget_planner":
        return calculateBudgetPlanner({
          monthlyIncome: currency === "INR" ? 100000 : 6000,
          currency,
        });
      case "cagr_goal":
        return calculateCagrGoal({
          initialValue: currency === "INR" ? 100000 : 10000,
          targetValue: currency === "INR" ? 500000 : 100000,
          years: 10,
          expectedAnnualReturn: 12,
          currency,
        });
    }
  }, [activeTool, currency]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-main)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Finance Tools Studio</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Run live calculators and send scenarios straight to ChatGPT
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-2.5 py-1 text-xs font-medium focus:outline-none"
            >
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tool Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] px-5 py-2.5">
          {TOOL_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTool === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTool(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-emerald-600 text-white"
                    : "bg-[var(--bg-composer)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Active Interactive Calculator */}
        <div className="flex-1 overflow-y-auto p-5">
          <FinanceWidget
            key={`${activeTool}-${currency}`}
            initialResult={presetResult}
            onAskAi={(prompt, result) => {
              onSendToChat(prompt, result);
              onClose();
            }}
          />

          <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 text-xs text-[var(--text-secondary)]">
            <p className="font-semibold text-[var(--text-primary)]">
              Pro Tip: Trigger Finance Tools directly in Chat
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4">
              <li>
                Type slash commands like <code>/scheme</code>, <code>/sip</code>,{" "}
                <code>/emi</code>, <code>/fd</code>, <code>/tax</code>,{" "}
                <code>/fire</code>, <code>/budget</code>, or <code>/cagr</code>.
              </li>
              <li>
                Or ask naturally: <em>&ldquo;Calculate PPF of ₹1.5 lakh for 15 years&rdquo;</em> or{" "}
                <em>&ldquo;Compare tax on ₹15 lakh&rdquo;</em>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
