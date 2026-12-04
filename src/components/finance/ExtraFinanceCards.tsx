"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Flame,
  Percent,
  Receipt,
  Sparkles,
} from "lucide-react";
import {
  calculateFdRd,
  calculateGovtScheme,
  calculateRetirementFire,
  calculateTaxEstimator,
  formatCompactCurrency,
  formatCurrency,
  GOVT_SCHEME_PRESETS,
} from "@/lib/finance";
import type {
  FdRdResult,
  FinanceToolResult,
  GovtSchemeId,
  GovtSchemeResult,
  RetirementFireResult,
  TaxEstimatorResult,
} from "@/types/chat";

const SCHEME_IDS: GovtSchemeId[] = ["ppf", "ssy", "nps", "scss", "nsc", "pomis"];

export function GovtSchemeCard({
  initial,
  onAskAi,
}: {
  initial: GovtSchemeResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateGovtScheme(params), [params]);
  const preset = GOVT_SCHEME_PRESETS[params.scheme];

  const maxVal = Math.max(1, data.maturityValue);
  const maxContribution =
    params.currency === "INR" ? preset.maxSliderInr : preset.maxSliderOther;
  const step = params.currency === "INR" ? preset.stepInr : preset.stepOther;
  const minContribution = params.currency === "INR" ? 500 : 100;

  const handleSelectScheme = (id: GovtSchemeId) => {
    const next = GOVT_SCHEME_PRESETS[id];
    const nextAmount =
      params.currency === "INR" ? next.defaultAmountInr : next.defaultAmountOther;
    setParams({
      ...params,
      scheme: id,
      contributionAmount: nextAmount,
      annualRate: next.defaultRate,
      tenureYears: next.defaultTenure,
    });
  };

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 text-teal-500">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">{data.schemeName}</h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {data.taxBenefit} • {data.lockInLabel}
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Evaluate my ${data.schemeName} plan: ${formatCurrency(
                  params.contributionAmount,
                  params.currency
                )} (${data.contributionMode}) at ${params.annualRate}% for ${
                  params.tenureYears
                } years (Maturity ${formatCurrency(
                  data.maturityValue,
                  params.currency
                )}). Explain withdrawal rules and tax treatment.`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 text-xs font-medium text-teal-600 transition hover:bg-teal-500/20 dark:text-teal-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>Analyze Scheme</span>
          </button>
        )}
      </div>

      {/* Scheme Selector Pills */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        {SCHEME_IDS.map((id) => {
          const item = GOVT_SCHEME_PRESETS[id];
          const active = params.scheme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectScheme(id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "bg-teal-600 text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.shortName} ({item.defaultRate}%)
            </button>
          );
        })}
      </div>

      {/* KPI Cards */}
      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">
            {data.periodicPayout ? "Total Return + Principal" : "Maturity Value"}
          </div>
          <div className="mt-0.5 text-sm font-bold text-teal-500">
            {formatCurrency(data.maturityValue, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Total Invested</div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.totalInvested, params.currency)}
          </div>
        </div>
        <div className="col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5 sm:col-span-1">
          <div className="text-[11px] text-[var(--text-muted)]">Interest Earned</div>
          <div className="mt-0.5 text-sm font-semibold text-emerald-500">
            +{formatCurrency(data.totalInterest, params.currency)}
          </div>
        </div>
      </div>

      {/* Special Payout / NPS Breakdown */}
      {data.periodicPayout && (
        <div className="mb-3 flex items-center justify-between rounded-xl border border-teal-500/25 bg-teal-500/10 px-3 py-2 text-xs">
          <span className="font-medium text-teal-700 dark:text-teal-300">
            {data.periodicPayout.label}
          </span>
          <span className="font-bold text-teal-600 dark:text-teal-400">
            {formatCurrency(data.periodicPayout.amount, params.currency)}
          </span>
        </div>
      )}

      {data.npsBreakdown && (
        <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl border border-teal-500/25 bg-teal-500/10 p-2.5 text-xs">
          <div>
            <div className="text-[10px] text-[var(--text-muted)]">60% Tax-Free Lump Sum</div>
            <div className="font-semibold">
              {formatCompactCurrency(data.npsBreakdown.lumpSum60, params.currency)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--text-muted)]">40% Annuity Corpus</div>
            <div className="font-semibold">
              {formatCompactCurrency(data.npsBreakdown.annuity40, params.currency)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--text-muted)]">Est. Pension (~6%)</div>
            <div className="font-semibold text-teal-500">
              {formatCurrency(data.npsBreakdown.estimatedMonthlyPension, params.currency)}/mo
            </div>
          </div>
        </div>
      )}

      {/* Yearly Growth Bar Chart */}
      <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>{data.maxLimitNote}</span>
          <span>Yr {data.yearlyBreakdown.length}</span>
        </div>
        <div className="flex h-20 items-end gap-1 pt-1">
          {data.yearlyBreakdown.map((pt) => {
            const totalPct = Math.max(6, (pt.totalValue / maxVal) * 100);
            const investedPct = Math.max(
              3,
              (pt.invested / Math.max(1, pt.totalValue)) * 100
            );
            return (
              <div
                key={pt.year}
                title={`Year ${pt.year}: ${formatCurrency(pt.totalValue, params.currency)}`}
                className="flex h-full flex-1 flex-col justify-end"
              >
                <div
                  style={{ height: `${totalPct}%` }}
                  className="flex w-full flex-col justify-end overflow-hidden rounded-t-sm bg-teal-500/85"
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
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>
              {data.contributionMode === "annual"
                ? "Annual Deposit"
                : data.contributionMode === "monthly"
                ? "Monthly Deposit"
                : "Lump-Sum Deposit"}
            </span>
            <span className="font-mono font-medium">
              {formatCompactCurrency(params.contributionAmount, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={minContribution}
            max={maxContribution}
            step={step}
            value={Math.min(params.contributionAmount, maxContribution)}
            onChange={(e) =>
              setParams({ ...params, contributionAmount: Number(e.target.value) })
            }
            className="w-full accent-teal-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Interest Rate</span>
            <span className="font-mono font-medium">{params.annualRate}%</span>
          </div>
          <input
            type="range"
            min={4}
            max={15}
            step={0.1}
            value={params.annualRate}
            onChange={(e) =>
              setParams({ ...params, annualRate: Number(e.target.value) })
            }
            className="w-full accent-teal-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Tenure</span>
            <span className="font-mono font-medium">{params.tenureYears} yrs</span>
          </div>
          <input
            type="range"
            min={preset.minTenure}
            max={preset.maxTenure}
            step={1}
            disabled={preset.minTenure === preset.maxTenure}
            value={params.tenureYears}
            onChange={(e) =>
              setParams({ ...params, tenureYears: Number(e.target.value) })
            }
            className="w-full accent-teal-500 disabled:opacity-50"
          />
        </label>
      </div>
    </div>
  );
}

export function FdRdCard({
  initial,
  onAskAi,
}: {
  initial: FdRdResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateFdRd(params), [params]);

  const switchMode = (nextMode: "fd" | "rd") => {
    if (nextMode === params.mode) return;
    const nextAmount =
      nextMode === "fd"
        ? params.currency === "INR"
          ? 500000
          : 25000
        : params.currency === "INR"
        ? 10000
        : 500;
    setParams({ ...params, mode: nextMode, amount: nextAmount });
  };

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-500">
            <Percent className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">
              {params.mode === "fd" ? "Fixed Deposit (FD)" : "Recurring Deposit (RD)"}{" "}
              Calculator
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Effective Yield: {data.effectiveAnnualYield}% • {params.compounding} compounding
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Analyze this ${params.mode.toUpperCase()} (${formatCurrency(
                  params.amount,
                  params.currency
                )} at ${data.effectiveRate}% for ${
                  params.tenureMonths
                } months, Maturity ${formatCurrency(
                  data.maturityAmount,
                  params.currency
                )}). Compare post-tax return vs debt mutual funds.`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-500/20 dark:text-indigo-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>Compare Yields</span>
          </button>
        )}
      </div>

      {/* Mode & Options */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(["fd", "rd"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                params.mode === m
                  ? "bg-indigo-600 text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-main)] text-[var(--text-secondary)]"
              }`}
            >
              {m === "fd" ? "Fixed Deposit (Lump Sum)" : "Recurring Deposit (Monthly)"}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={params.seniorCitizen}
            onChange={(e) =>
              setParams({ ...params, seniorCitizen: e.target.checked })
            }
            className="accent-indigo-500"
          />
          <span>Senior Citizen (+0.5%)</span>
        </label>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Maturity Amount</div>
          <div className="mt-0.5 text-sm font-bold text-indigo-500">
            {formatCurrency(data.maturityAmount, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Principal</div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.investedAmount, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Interest Earned</div>
          <div className="mt-0.5 text-sm font-semibold text-emerald-500">
            +{formatCurrency(data.interestEarned, params.currency)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>{params.mode === "fd" ? "Deposit Amount" : "Monthly Deposit"}</span>
            <span className="font-mono font-medium">
              {formatCompactCurrency(params.amount, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={
              params.mode === "fd"
                ? params.currency === "INR"
                  ? 10000
                  : 1000
                : params.currency === "INR"
                ? 1000
                : 100
            }
            max={
              params.mode === "fd"
                ? params.currency === "INR"
                  ? 5000000
                  : 250000
                : params.currency === "INR"
                ? 100000
                : 5000
            }
            step={
              params.mode === "fd"
                ? params.currency === "INR"
                  ? 10000
                  : 500
                : params.currency === "INR"
                ? 500
                : 50
            }
            value={params.amount}
            onChange={(e) => setParams({ ...params, amount: Number(e.target.value) })}
            className="w-full accent-indigo-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Base Rate ({data.effectiveRate}% eff.)</span>
            <span className="font-mono font-medium">{params.annualRate}%</span>
          </div>
          <input
            type="range"
            min={2}
            max={12}
            step={0.25}
            value={params.annualRate}
            onChange={(e) =>
              setParams({ ...params, annualRate: Number(e.target.value) })
            }
            className="w-full accent-indigo-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Tenure</span>
            <span className="font-mono font-medium">{params.tenureMonths} mos</span>
          </div>
          <input
            type="range"
            min={6}
            max={120}
            step={6}
            value={params.tenureMonths}
            onChange={(e) =>
              setParams({ ...params, tenureMonths: Number(e.target.value) })
            }
            className="w-full accent-indigo-500"
          />
        </label>
      </div>
    </div>
  );
}

export function TaxEstimatorCard({
  initial,
  onAskAi,
}: {
  initial: TaxEstimatorResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateTaxEstimator(params), [params]);

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-500">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">
              {data.mode === "india_regimes"
                ? "Income Tax: New vs Old Regime"
                : "Income Tax & Take-Home Estimator"}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Recommended:{" "}
              <span className="font-semibold text-emerald-500">
                {data.recommendedRegime}
              </span>{" "}
              ({data.effectiveTaxRate}% effective rate)
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `On an annual income of ${formatCurrency(
                  params.annualIncome,
                  params.currency
                )}, my estimated tax is ${formatCurrency(
                  Math.min(data.newRegimeTax, data.oldRegimeTax),
                  params.currency
                )} (${data.recommendedRegime}). What legal tax-saving options should I consider?`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>Tax Saving Tips</span>
          </button>
        )}
      </div>

      {data.mode === "india_regimes" ? (
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">New Regime Tax</div>
            <div className="mt-0.5 text-sm font-bold text-emerald-500">
              {formatCurrency(data.newRegimeTax, params.currency)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">Old Regime Tax</div>
            <div className="mt-0.5 text-sm font-semibold">
              {formatCurrency(data.oldRegimeTax, params.currency)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">Regime Savings</div>
            <div className="mt-0.5 text-sm font-semibold text-sky-500">
              {formatCurrency(data.taxSavings, params.currency)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">Monthly Take-Home</div>
            <div className="mt-0.5 text-sm font-semibold">
              {formatCurrency(data.monthlyTakeHome, params.currency)}
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-4 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">Estimated Tax</div>
            <div className="mt-0.5 text-sm font-bold text-rose-500">
              {formatCurrency(data.newRegimeTax, params.currency)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">Annual Take-Home</div>
            <div className="mt-0.5 text-sm font-semibold text-emerald-500">
              {formatCurrency(data.annualTakeHome, params.currency)}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
            <div className="text-[11px] text-[var(--text-muted)]">Monthly Take-Home</div>
            <div className="mt-0.5 text-sm font-semibold">
              {formatCurrency(data.monthlyTakeHome, params.currency)}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Gross Annual Income</span>
            <span className="font-mono font-medium">
              {formatCompactCurrency(params.annualIncome, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={params.currency === "INR" ? 300000 : 20000}
            max={params.currency === "INR" ? 10000000 : 500000}
            step={params.currency === "INR" ? 50000 : 5000}
            value={params.annualIncome}
            onChange={(e) =>
              setParams({ ...params, annualIncome: Number(e.target.value) })
            }
            className="w-full accent-rose-500"
          />
        </label>

        {data.mode === "india_regimes" ? (
          <label className="block text-xs">
            <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
              <span>Sec 80C (PPF/ELSS/EPF)</span>
              <span className="font-mono font-medium">
                {formatCurrency(params.deductions80C, params.currency)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={150000}
              step={10000}
              value={params.deductions80C}
              onChange={(e) =>
                setParams({ ...params, deductions80C: Number(e.target.value) })
              }
              className="w-full accent-rose-500"
            />
          </label>
        ) : (
          <label className="block text-xs">
            <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
              <span>Pre-Tax Retirement / Deductions</span>
              <span className="font-mono font-medium">
                {formatCurrency(params.otherDeductions, params.currency)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={50000}
              step={1000}
              value={params.otherDeductions}
              onChange={(e) =>
                setParams({ ...params, otherDeductions: Number(e.target.value) })
              }
              className="w-full accent-rose-500"
            />
          </label>
        )}
      </div>
    </div>
  );
}

export function RetirementFireCard({
  initial,
  onAskAi,
}: {
  initial: RetirementFireResult;
  onAskAi?: (prompt: string, result: FinanceToolResult) => void;
}) {
  const [params, setParams] = useState(initial.input);
  const data = useMemo(() => calculateRetirementFire(params), [params]);

  return (
    <div className="my-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/15 text-orange-500">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Retirement &amp; FIRE Planner</h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {data.yearsToRetire} yrs to age {params.retirementAge} • 4% Safe Withdrawal Rule
            </p>
          </div>
        </div>
        {onAskAi && (
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Review my FIRE retirement plan: Age ${params.currentAge} retiring at ${
                  params.retirementAge
                }, target corpus ${formatCurrency(
                  data.fireTargetCorpus,
                  params.currency
                )}, projected ${formatCurrency(
                  data.projectedCorpus,
                  params.currency
                )} (${data.readinessPct}% ready). How should I structure my portfolio?`,
                data
              )
            }
            className="flex items-center gap-1 rounded-lg border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-medium text-orange-600 transition hover:bg-orange-500/20 dark:text-orange-400"
          >
            <Sparkles className="h-3 w-3" />
            <span>FIRE Strategy</span>
          </button>
        )}
      </div>

      {/* Readiness Progress */}
      <div className="mb-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[var(--text-secondary)]">FIRE Readiness</span>
          <span className="font-bold text-orange-500">{data.readinessPct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
          <div
            style={{ width: `${Math.min(100, data.readinessPct)}%` }}
            className={`h-full transition-all ${
              data.readinessPct >= 100 ? "bg-emerald-500" : "bg-orange-500"
            }`}
          />
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">FIRE Target (25x)</div>
          <div className="mt-0.5 text-sm font-bold text-orange-500">
            {formatCompactCurrency(data.fireTargetCorpus, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Projected Corpus</div>
          <div className="mt-0.5 text-sm font-semibold text-emerald-500">
            {formatCompactCurrency(data.projectedCorpus, params.currency)}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">4% Safe Withdrawal</div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.safeMonthlyWithdrawal, params.currency)}/mo
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-2.5">
          <div className="text-[11px] text-[var(--text-muted)]">Required Monthly SIP</div>
          <div className="mt-0.5 text-sm font-semibold">
            {formatCurrency(data.requiredMonthlySavings, params.currency)}/mo
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Retirement Age</span>
            <span className="font-mono font-medium">
              {params.retirementAge} (in {data.yearsToRetire}y)
            </span>
          </div>
          <input
            type="range"
            min={params.currentAge + 3}
            max={70}
            step={1}
            value={params.retirementAge}
            onChange={(e) =>
              setParams({ ...params, retirementAge: Number(e.target.value) })
            }
            className="w-full accent-orange-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Monthly Expenses</span>
            <span className="font-mono font-medium">
              {formatCurrency(params.monthlyExpense, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={params.currency === "INR" ? 15000 : 1000}
            max={params.currency === "INR" ? 300000 : 15000}
            step={params.currency === "INR" ? 5000 : 250}
            value={params.monthlyExpense}
            onChange={(e) =>
              setParams({ ...params, monthlyExpense: Number(e.target.value) })
            }
            className="w-full accent-orange-500"
          />
        </label>

        <label className="block text-xs">
          <div className="mb-1 flex justify-between text-[var(--text-secondary)]">
            <span>Monthly Savings</span>
            <span className="font-mono font-medium">
              {formatCurrency(params.monthlySavings, params.currency)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={params.currency === "INR" ? 300000 : 15000}
            step={params.currency === "INR" ? 2500 : 200}
            value={params.monthlySavings}
            onChange={(e) =>
              setParams({ ...params, monthlySavings: Number(e.target.value) })
            }
            className="w-full accent-orange-500"
          />
        </label>
      </div>
    </div>
  );
}
