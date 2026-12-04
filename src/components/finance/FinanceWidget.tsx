"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Landmark,
  PiggyBank,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  calculateBudgetPlanner,
  calculateCagrGoal,
  calculateCompoundSip,
  calculateLoanEmi,
  formatCompactCurrency,
  formatCurrency,
} from "@/lib/finance";
import {
  FdRdCard,
  GovtSchemeCard,
  RetirementFireCard,
  TaxEstimatorCard,
} from "@/components/finance/ExtraFinanceCards";
import type {
  BudgetPlannerResult,
  CagrGoalResult,
  CompoundSipResult,
  FinanceToolResult,
  LoanEmiResult,
} from "@/types/chat";

interface FinanceWidgetProps {
  initialResult: FinanceToolResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}

function CompoundSipCard({
  initial,
  onAskAi,
}: {
  initial: CompoundSipResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateCompoundSip(params), [params]);

  const maxVal = Math.max(1, data.finalValue);
  const points = data.yearlyBreakdown;

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">
              Compound Interest &amp; SIP Calculator
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Interactive wealth growth simulator ({params.currency})
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Analyze this SIP plan: Initial ${formatCurrency(
                  params.initialAmount,
                  params.currency
                )}, Monthly ${formatCurrency(
                  params.monthlyContribution,
                  params.currency
                )}, ${params.annualReturnRate}% return for ${
                  params.years
                } years (Projected ${formatCurrency(
                  data.finalValue,
                  params.currency
                )}). Give optimization tips.`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>Analyze in Chat</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Final Corpus</div>
          <div className="mt-0.5 text-sm font-bold text-emerald-500">
            {formatCurrency(data.finalValue, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Total Invested</div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.totalInvested, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Wealth Gained</div>
          <div className="mt-0.5 text-sm font-semibold text-sky-500">
            +{formatCurrency(data.totalInterest, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">
            Real Value ({params.inflationRate}% infl.)
          </div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.inflationAdjustedFinalValue, params.currency)}
          </div>
        </div>
      </div>

      {/* Mini Bar Growth Chart */}
      <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>Year-by-Year Growth ({data.wealthMultiplier}x multiplier)</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-slate-400" />
              Invested
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Gains
            </span>
          </div>
        </div>
        <div className="flex h-28 items-end gap-1 pt-2">
          {points.map((pt) => {
            const totalPct = Math.max(4, (pt.totalValue / maxVal) * 100);
            const investedPct = Math.max(
              2,
              (pt.invested / Math.max(1, pt.totalValue)) * 100
            );
            return (
              <div
                key={pt.year}
                title={`Year ${pt.year}: ${formatCurrency(
                  pt.totalValue,
                  params.currency
                )} (Invested ${formatCurrency(pt.invested, params.currency)})`}
                className="group relative flex h-full flex-1 flex-col justify-end"
              >
                <div
                  style={{ height: `${totalPct}%` }}
                  className="flex w-full flex-col justify-end overflow-hidden rounded-t-sm bg-emerald-500/85 transition-all group-hover:bg-emerald-400"
                >
                  <div
                    style={{ height: `${investedPct}%` }}
                    className="w-full bg-slate-400/80 dark:bg-slate-500/80"
                  />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-[var(--text-muted)]">
          <span>Yr 1</span>
          <span>Yr {Math.ceil(points.length / 2)}</span>
          <span>
            Yr {points.length} ({formatCompactCurrency(data.finalValue, params.currency)})
          </span>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Initial Lump Sum</span>
            <span className="font-mono font-medium">
              {formatCurrency(params.initialAmount, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={params.currency === "INR" ? 2000000 : 100000}
            step={params.currency === "INR" ? 10000 : 500}
            value={params.initialAmount}
            onChange={(e) =>
              setParams({ ...params, initialAmount: Number(e.target.value) })
            }
            className="w-full accent-emerald-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Monthly Contribution</span>
            <span className="font-mono font-medium">
              {formatCurrency(params.monthlyContribution, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={params.currency === "INR" ? 200000 : 10000}
            step={params.currency === "INR" ? 1000 : 50}
            value={params.monthlyContribution}
            onChange={(e) =>
              setParams({
                ...params,
                monthlyContribution: Number(e.target.value),
              })
            }
            className="w-full accent-emerald-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Annual Return Rate</span>
            <span className="font-mono font-medium">{params.annualReturnRate}%</span>
          </div>
          <input
            type="range"
            min={1}
            max={25}
            step={0.5}
            value={params.annualReturnRate}
            onChange={(e) =>
              setParams({
                ...params,
                annualReturnRate: Number(e.target.value),
              })
            }
            className="w-full accent-emerald-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Time Horizon</span>
            <span className="font-mono font-medium">{params.years} years</span>
          </div>
          <input
            type="range"
            min={1}
            max={40}
            step={1}
            value={params.years}
            onChange={(e) =>
              setParams({ ...params, years: Number(e.target.value) })
            }
            className="w-full accent-emerald-500"
          />
        </label>
      </div>
    </div>
  );
}

function LoanEmiCard({
  initial,
  onAskAi,
}: {
  initial: LoanEmiResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateLoanEmi(params), [params]);
  const principalPct = Math.max(0, 100 - data.interestPercentage);

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Loan &amp; Mortgage EMI Planner</h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Amortization &amp; interest cost breakdown ({params.currency})
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Evaluate this loan: Principal ${formatCurrency(
                  params.principal,
                  params.currency
                )}, ${params.annualInterestRate}% for ${
                  params.tenureYears
                } years (Monthly EMI ${formatCurrency(
                  data.monthlyEmi,
                  params.currency
                )}, Total Interest ${formatCurrency(
                  data.totalInterest,
                  params.currency
                )}). How much can prepayment save?`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 transition hover:bg-amber-500/20 dark:text-amber-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>Prepayment Tips</span>
          </button>
        )}
      </div>

      <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Monthly EMI</div>
          <div className="mt-0.5 text-base font-bold text-amber-500">
            {formatCurrency(data.monthlyEmi, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Total Interest</div>
          <div className="mt-0.5 text-sm font-semibold text-rose-500">
            {formatCurrency(data.totalInterest, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Total Payment</div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.totalPayment, params.currency)}
          </div>
        </div>
      </div>

      {/* Principal vs Interest Bar */}
      <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3">
        <div className="mb-1.5 flex justify-between text-[11px]">
          <span>Principal ({principalPct.toFixed(1)}%)</span>
          <span>Interest ({data.interestPercentage}%)</span>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-rose-500/80">
          <div
            style={{ width: `${principalPct}%` }}
            className="h-full bg-emerald-500 transition-all"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Loan Amount</span>
            <span className="font-mono font-medium">
              {formatCompactCurrency(params.principal, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={params.currency === "INR" ? 100000 : 5000}
            max={params.currency === "INR" ? 20000000 : 1500000}
            step={params.currency === "INR" ? 50000 : 5000}
            value={params.principal}
            onChange={(e) =>
              setParams({ ...params, principal: Number(e.target.value) })
            }
            className="w-full accent-amber-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Interest Rate</span>
            <span className="font-mono font-medium">
              {params.annualInterestRate}%
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={20}
            step={0.25}
            value={params.annualInterestRate}
            onChange={(e) =>
              setParams({
                ...params,
                annualInterestRate: Number(e.target.value),
              })
            }
            className="w-full accent-amber-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Tenure</span>
            <span className="font-mono font-medium">{params.tenureYears} yrs</span>
          </div>
          <input
            type="range"
            min={1}
            max={30}
            step={1}
            value={params.tenureYears}
            onChange={(e) =>
              setParams({ ...params, tenureYears: Number(e.target.value) })
            }
            className="w-full accent-amber-500"
          />
        </label>
      </div>
    </div>
  );
}

function BudgetPlannerCard({
  initial,
  onAskAi,
}: {
  initial: BudgetPlannerResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateBudgetPlanner(params), [params]);

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500">
            <PiggyBank className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">50/30/20 Cashflow &amp; Budget</h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Status:{" "}
              <span className="font-semibold text-emerald-500">
                {data.healthStatus}
              </span>
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Review my monthly budget on ${formatCurrency(
                  params.monthlyIncome,
                  params.currency
                )} income: Needs ${data.percentages.needs}%, Wants ${
                  data.percentages.wants
                }%, Savings ${data.percentages.savings}%. Suggest practical optimizations.`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>Optimize Budget</span>
          </button>
        )}
      </div>

      {/* Allocation Bar */}
      <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3">
        <div className="mb-2 flex h-3 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
          <div
            style={{ width: `${Math.min(100, data.percentages.needs)}%` }}
            className="bg-sky-500 transition-all"
            title={`Needs ${data.percentages.needs}%`}
          />
          <div
            style={{ width: `${Math.min(100, data.percentages.wants)}%` }}
            className="bg-violet-500 transition-all"
            title={`Wants ${data.percentages.wants}%`}
          />
          <div
            style={{ width: `${Math.min(100, data.percentages.savings)}%` }}
            className="bg-emerald-500 transition-all"
            title={`Savings ${data.percentages.savings}%`}
          />
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <span className="text-[var(--text-muted)]">Needs ({data.percentages.needs}%)</span>
            <div className="font-semibold">
              {formatCurrency(data.input.needsAmount, params.currency)}
            </div>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">Wants ({data.percentages.wants}%)</span>
            <div className="font-semibold">
              {formatCurrency(data.input.wantsAmount, params.currency)}
            </div>
          </div>
          <div>
            <span className="text-[var(--text-muted)]">
              Savings ({data.percentages.savings}%)
            </span>
            <div className="font-semibold text-emerald-500">
              {formatCurrency(data.input.savingsAmount, params.currency)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Monthly Income</span>
            <span className="font-mono font-medium">
              {formatCurrency(params.monthlyIncome, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={params.currency === "INR" ? 15000 : 1000}
            max={params.currency === "INR" ? 500000 : 30000}
            step={params.currency === "INR" ? 5000 : 250}
            value={params.monthlyIncome}
            onChange={(e) => {
              const inc = Number(e.target.value);
              setParams({
                ...params,
                monthlyIncome: inc,
                needsAmount: Math.round(inc * 0.5),
                wantsAmount: Math.round(inc * 0.3),
                savingsAmount: Math.round(inc * 0.2),
              });
            }}
            className="w-full accent-sky-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Needs (Essential Bills)</span>
            <span className="font-mono font-medium">
              {formatCurrency(params.needsAmount, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={params.monthlyIncome}
            step={params.currency === "INR" ? 1000 : 100}
            value={params.needsAmount}
            onChange={(e) => {
              const needs = Number(e.target.value);
              const remaining = Math.max(0, params.monthlyIncome - needs);
              const wants = Math.min(params.wantsAmount, remaining);
              setParams({
                ...params,
                needsAmount: needs,
                wantsAmount: wants,
                savingsAmount: Math.max(0, remaining - wants),
              });
            }}
            className="w-full accent-sky-500"
          />
        </label>
      </div>
    </div>
  );
}

function CagrGoalCard({
  initial,
  onAskAi,
}: {
  initial: CagrGoalResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateCagrGoal(params), [params]);

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15 text-violet-500">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">CAGR &amp; Wealth Goal Planner</h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Rule of 72 &amp; required return calculator ({params.currency})
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `I want to grow ${formatCurrency(
                  params.initialValue,
                  params.currency
                )} to ${formatCurrency(params.targetValue, params.currency)} in ${
                  params.years
                } years (Required CAGR ${data.requiredCagr}%, or ${formatCurrency(
                  data.requiredMonthlySip,
                  params.currency
                )}/mo SIP at ${params.expectedAnnualReturn}%). Suggest an asset allocation.`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-600 transition hover:bg-violet-500/20 dark:text-violet-400"
          >
            <ArrowUpRight className="h-3 w-3" />
            <span>Allocation Strategy</span>
          </button>
        )}
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Required CAGR</div>
          <div className="mt-0.5 text-base font-bold text-violet-500">
            {data.requiredCagr}%
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Rule of 72 Doubling</div>
          <div className="mt-0.5 text-sm font-semibold">
            {data.doublingYearsRule72} yrs
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Monthly SIP Gap</div>
          <div className="mt-0.5 text-sm font-semibold text-emerald-500">
            {formatCurrency(data.requiredMonthlySip, params.currency)}/mo
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Starting Capital</span>
            <span className="font-mono font-medium">
              {formatCompactCurrency(params.initialValue, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={params.currency === "INR" ? 10000 : 1000}
            max={params.currency === "INR" ? 5000000 : 250000}
            step={params.currency === "INR" ? 10000 : 1000}
            value={params.initialValue}
            onChange={(e) =>
              setParams({ ...params, initialValue: Number(e.target.value) })
            }
            className="w-full accent-violet-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Target Goal</span>
            <span className="font-mono font-medium">
              {formatCompactCurrency(params.targetValue, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={params.initialValue}
            max={params.currency === "INR" ? 50000000 : 2000000}
            step={params.currency === "INR" ? 50000 : 5000}
            value={params.targetValue}
            onChange={(e) =>
              setParams({ ...params, targetValue: Number(e.target.value) })
            }
            className="w-full accent-violet-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Horizon</span>
            <span className="font-mono font-medium">{params.years} years</span>
          </div>
          <input
            type="range"
            min={1}
            max={35}
            step={1}
            value={params.years}
            onChange={(e) =>
              setParams({ ...params, years: Number(e.target.value) })
            }
            className="w-full accent-violet-500"
          />
        </label>
      </div>
    </div>
  );
}

export function FinanceWidget({ initialResult, onAskAi }: FinanceWidgetProps) {
  switch (initialResult.tool) {
    case "compound_sip":
      return <CompoundSipCard initial={initialResult} onAskAi={onAskAi} />;
    case "loan_emi":
      return <LoanEmiCard initial={initialResult} onAskAi={onAskAi} />;
    case "budget_planner":
      return <BudgetPlannerCard initial={initialResult} onAskAi={onAskAi} />;
    case "cagr_goal":
      return <CagrGoalCard initial={initialResult} onAskAi={onAskAi} />;
    case "govt_scheme":
      return <GovtSchemeCard initial={initialResult} onAskAi={onAskAi} />;
    case "fd_rd":
      return <FdRdCard initial={initialResult} onAskAi={onAskAi} />;
    case "tax_estimator":
      return <TaxEstimatorCard initial={initialResult} onAskAi={onAskAi} />;
    case "retirement_fire":
      return <RetirementFireCard initial={initialResult} onAskAi={onAskAi} />;
  }
}
