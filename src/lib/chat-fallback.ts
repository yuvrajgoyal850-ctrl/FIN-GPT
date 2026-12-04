import {
  detectAndRunFinanceTool,
  formatCurrency,
} from "@/lib/finance";
import type { CurrencyCode, FinanceToolResult } from "@/types/chat";

export function formatFinanceSummaryMarkdown(result: FinanceToolResult): string {
  switch (result.tool) {
    case "compound_sip": {
      const c = result.input.currency;
      return [
        `Here is your **Compound Interest & SIP Projection** over **${result.input.years} years** at **${result.input.annualReturnRate}%** annual return:`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| Initial Investment | ${formatCurrency(result.input.initialAmount, c)} |`,
        `| Monthly Contribution (SIP) | ${formatCurrency(result.input.monthlyContribution, c)} |`,
        `| Total Principal Invested | ${formatCurrency(result.totalInvested, c)} |`,
        `| Estimated Wealth Gained | ${formatCurrency(result.totalInterest, c)} |`,
        `| **Projected Final Corpus** | **${formatCurrency(result.finalValue, c)}** |`,
        `| Inflation-Adjusted Value (${result.input.inflationRate}%/yr) | ${formatCurrency(result.inflationAdjustedFinalValue, c)} |`,
        "",
        `Your money grows by **${result.wealthMultiplier}x** of total contributions. Use the interactive sliders in the card above to test higher monthly contributions or different return rates.`,
      ].join("\n");
    }

    case "loan_emi": {
      const c = result.input.currency;
      return [
        `Here is your **Loan / Mortgage EMI Breakdown** for **${formatCurrency(result.input.principal, c)}** at **${result.input.annualInterestRate}%** over **${result.input.tenureYears} years**:`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| **Monthly EMI** | **${formatCurrency(result.monthlyEmi, c)}** |`,
        `| Principal Amount | ${formatCurrency(result.input.principal, c)} |`,
        `| Total Interest Payable | ${formatCurrency(result.totalInterest, c)} (${result.interestPercentage}% of total) |`,
        `| Total Repayment | ${formatCurrency(result.totalPayment, c)} |`,
        "",
        `Tip: Making even **1 extra EMI payment per year** or reducing tenure by a few years can significantly cut down your total interest cost. Adjust the sliders above to compare scenarios.`,
      ].join("\n");
    }

    case "budget_planner": {
      const c = result.input.currency;
      return [
        `Here is your **50/30/20 Monthly Budget Breakdown** for an income of **${formatCurrency(result.input.monthlyIncome, c)}/month** (Status: **${result.healthStatus}**):`,
        "",
        "| Category | Current | 50/30/20 Target |",
        "| --- | --- | --- |",
        `| Needs (${result.percentages.needs}%) | ${formatCurrency(result.input.needsAmount, c)} | ${formatCurrency(result.recommended.needs, c)} (50%) |`,
        `| Wants (${result.percentages.wants}%) | ${formatCurrency(result.input.wantsAmount, c)} | ${formatCurrency(result.recommended.wants, c)} (30%) |`,
        `| Savings & Investing (${result.percentages.savings}%) | ${formatCurrency(result.input.savingsAmount, c)} | ${formatCurrency(result.recommended.savings, c)} (20%) |`,
        "",
        `- **Annual Savings Pace:** ${formatCurrency(result.annualSavingsProjection, c)} / year`,
        `- **6-Month Emergency Fund Target:** ${formatCurrency(result.sixMonthEmergencyTarget, c)}`,
      ].join("\n");
    }

    case "cagr_goal": {
      const c = result.input.currency;
      return [
        `Here is your **CAGR & Goal Plan** to grow **${formatCurrency(result.input.initialValue, c)}** to **${formatCurrency(result.input.targetValue, c)}** in **${result.input.years} years**:`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| **Required Annual CAGR** | **${result.requiredCagr}%** |`,
        `| Doubling Time (Rule of 72 at ${result.input.expectedAnnualReturn}%) | ${result.doublingYearsRule72} years |`,
        `| Projected at ${result.input.expectedAnnualReturn}% (Lump Sum Only) | ${formatCurrency(result.projectedAtExpectedReturn, c)} |`,
        `| Additional Monthly SIP Needed (at ${result.input.expectedAnnualReturn}%) | ${formatCurrency(result.requiredMonthlySip, c)} / mo |`,
        "",
        result.requiredCagr > 18
          ? `A **${result.requiredCagr}%** CAGR is aggressive for lump-sum alone—adding a recurring monthly contribution of **${formatCurrency(result.requiredMonthlySip, c)}** makes the goal much more achievable at a realistic ${result.input.expectedAnnualReturn}% return.`
          : `A **${result.requiredCagr}%** CAGR is within historical equity/balanced portfolio ranges over a multi-year horizon.`,
      ].join("\n");
    }

    case "govt_scheme": {
      const c = result.input.currency;
      const contribLabel =
        result.contributionMode === "annual"
          ? "Annual Contribution"
          : result.contributionMode === "monthly"
          ? "Monthly Contribution"
          : "Lump-Sum Deposit";
      const rows = [
        `Here is your **${result.schemeName}** projection at **${result.input.annualRate}% p.a.** over **${result.input.tenureYears} years**:`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| ${contribLabel} | ${formatCurrency(result.input.contributionAmount, c)} |`,
        `| Total Invested | ${formatCurrency(result.totalInvested, c)} |`,
        `| Total Interest Earned | ${formatCurrency(result.totalInterest, c)} |`,
        `| **Maturity Value** | **${formatCurrency(result.maturityValue, c)}** |`,
        `| Tax Benefit | ${result.taxBenefit} |`,
        `| Lock-in & Rules | ${result.lockInLabel} (${result.maxLimitNote}) |`,
      ];
      if (result.periodicPayout) {
        rows.push(
          `| **${result.periodicPayout.label}** | **${formatCurrency(result.periodicPayout.amount, c)}** |`
        );
      }
      if (result.npsBreakdown) {
        rows.push(
          `| 60% Tax-Free Lump Sum | ${formatCurrency(result.npsBreakdown.lumpSum60, c)} |`,
          `| 40% Annuity Corpus | ${formatCurrency(result.npsBreakdown.annuity40, c)} (~${formatCurrency(result.npsBreakdown.estimatedMonthlyPension, c)}/mo pension) |`
        );
      }
      return rows.join("\n");
    }

    case "fd_rd": {
      const c = result.input.currency;
      const label =
        result.input.mode === "fd" ? "Fixed Deposit (FD)" : "Recurring Deposit (RD)";
      return [
        `Here is your **${label} Projection** at **${result.effectiveRate}% p.a.** (${result.input.compounding} compounding) for **${result.input.tenureMonths} months**:`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| Total Principal Invested | ${formatCurrency(result.investedAmount, c)} |`,
        `| Interest Earned | ${formatCurrency(result.interestEarned, c)} |`,
        `| **Maturity Value** | **${formatCurrency(result.maturityAmount, c)}** |`,
        `| Effective Annual Yield | ${result.effectiveAnnualYield}% |`,
      ].join("\n");
    }

    case "tax_estimator": {
      const c = result.input.currency;
      if (result.mode === "india_regimes") {
        return [
          `Here is your **Income Tax Comparison** on **${formatCurrency(result.input.annualIncome, c)}** gross annual income:`,
          "",
          "| Regime | Estimated Tax |",
          "| --- | --- |",
          `| **New Tax Regime** | **${formatCurrency(result.newRegimeTax, c)}** |`,
          `| Old Tax Regime (with 80C/80D/NPS) | ${formatCurrency(result.oldRegimeTax, c)} |`,
          `| **Recommended** | **${result.recommendedRegime}** (saves ${formatCurrency(result.taxSavings, c)}) |`,
          `| Effective Tax Rate | ${result.effectiveTaxRate}% |`,
          `| Estimated Monthly Take-Home | ${formatCurrency(result.monthlyTakeHome, c)} / mo |`,
        ].join("\n");
      }
      return [
        `Here is your **Income Tax Estimate** on **${formatCurrency(result.input.annualIncome, c)}** gross annual income:`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| Estimated Annual Tax | ${formatCurrency(result.newRegimeTax, c)} |`,
        `| Effective Tax Rate | ${result.effectiveTaxRate}% |`,
        `| Annual Take-Home | ${formatCurrency(result.annualTakeHome, c)} |`,
        `| Monthly Take-Home | ${formatCurrency(result.monthlyTakeHome, c)} / mo |`,
      ].join("\n");
    }

    case "retirement_fire": {
      const c = result.input.currency;
      return [
        `Here is your **Retirement & FIRE Plan** (retiring at age **${result.input.retirementAge}** in **${result.yearsToRetire} years**):`,
        "",
        "| Metric | Value |",
        "| --- | --- |",
        `| Inflation-Adjusted Monthly Expense | ${formatCurrency(result.futureMonthlyExpense, c)} / mo |`,
        `| **FIRE Target Corpus (25x)** | **${formatCurrency(result.fireTargetCorpus, c)}** |`,
        `| Projected Corpus at ${result.input.expectedReturn}% | ${formatCurrency(result.projectedCorpus, c)} (${result.readinessPct}% ready) |`,
        `| Safe Monthly Withdrawal (4% Rule) | ${formatCurrency(result.safeMonthlyWithdrawal, c)} / mo |`,
        `| Required Monthly Savings for Full FIRE | ${formatCurrency(result.requiredMonthlySavings, c)} / mo |`,
      ].join("\n");
    }
  }
}

export function generateSimulatedResponse(
  prompt: string,
  model: string,
  defaultCurrency: CurrencyCode = "USD"
): { text: string; tools: FinanceToolResult[] } {
  const financeResult = detectAndRunFinanceTool(prompt, defaultCurrency);
  if (financeResult) {
    return {
      text: formatFinanceSummaryMarkdown(financeResult),
      tools: [financeResult],
    };
  }

  const lower = prompt.toLowerCase();

  if (/\b(async|await|promise|typescript|javascript|react|hook)\b/i.test(lower)) {
    return {
      text: [
        `Here is a clean, production-ready example using **TypeScript** and \`async/await\` with proper error handling and cancellation:`,
        "",
        "```typescript",
        "interface ApiResponse<T> {",
        "  data: T;",
        "  timestamp: number;",
        "}",
        "",
        "export async function fetchWithTimeout<T>(",
        "  url: string,",
        "  timeoutMs = 5000",
        "): Promise<ApiResponse<T>> {",
        "  const controller = new AbortController();",
        "  const timer = setTimeout(() => controller.abort(), timeoutMs);",
        "",
        "  try {",
        "    const res = await fetch(url, { signal: controller.signal });",
        "    if (!res.ok) {",
        "      throw new Error(`Request failed with status ${res.status}`);",
        "    }",
        "    const data = (await res.json()) as T;",
        "    return { data, timestamp: Date.now() };",
        "  } finally {",
        "    clearTimeout(timer);",
        "  }",
        "}",
        "```",
        "",
        "### Key Takeaways",
        "- **`AbortController`** prevents hanging requests from leaking resources.",
        "- **`finally`** guarantees the timeout timer is always cleared, even on errors.",
        "- **Generic `<T>`** preserves strict end-to-end TypeScript inference.",
      ].join("\n"),
      tools: [],
    };
  }

  if (/\b(python|pandas|fastapi|data|algorithm|sort)\b/i.test(lower)) {
    return {
      text: [
        "Here is a concise **Python** implementation with type hints and clear complexity characteristics:",
        "",
        "```python",
        "from dataclasses import dataclass",
        "from typing import List",
        "",
        "@dataclass",
        "class PortfolioHolding:",
        "    symbol: str",
        "    shares: float",
        "    price: float",
        "",
        "    @property",
        "    def market_value(self) -> float:",
        "        return round(self.shares * self.price, 2)",
        "",
        "def total_portfolio_value(holdings: List[PortfolioHolding]) -> float:",
        "    return round(sum(h.market_value for h in holdings), 2)",
        "```",
        "",
        "You can extend this pattern with `collections.defaultdict` or `pandas` if you want sector-level aggregation.",
      ].join("\n"),
      tools: [],
    };
  }

  return {
    text: [
      `I'm responding in **Simulated Mode** (using \`${model}\` profile — add an OpenAI or Gemini API key in **Settings** or \`.env.local\` anytime for live model responses).`,
      "",
      `You asked: **"${prompt.slice(0, 140)}${prompt.length > 140 ? "..." : ""}"**`,
      "",
      "Here are a few things I can help you with right now:",
      "",
      "1. **Interactive Finance Tools** — Ask things like:",
      "   - *\"Calculate PPF of ₹1.5 lakh per year for 15 years\"* (or SSY, NPS, SCSS, NSC, PO MIS)",
      "   - *\"Compare New vs Old income tax on ₹15 lakh salary\"*",
      "   - *\"Calculate FD of ₹5 lakh at 7.25% for 3 years\"*",
      "   - *\"Calculate SIP of $500/month for 15 years at 12% return\"*",
      "   - *\"What is the EMI on a $300,000 mortgage at 6.5% for 30 years?\"*",
      "2. **Code & Debugging** — Ask for TypeScript, React, Python, SQL, or architecture examples with syntax-highlighted code blocks.",
      "3. **Finance Studio** — Click **Finance Tools** in the sidebar or composer to run interactive calculators and send results straight into chat.",
    ].join("\n"),
    tools: [],
  };
}
