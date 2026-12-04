import type {
  BudgetPlannerInput,
  BudgetPlannerResult,
  CagrGoalInput,
  CagrGoalResult,
  CompoundSipInput,
  CompoundSipResult,
  CurrencyCode,
  FdRdInput,
  FdRdResult,
  FinanceToolResult,
  GovtSchemeId,
  GovtSchemeInput,
  GovtSchemeResult,
  LoanEmiInput,
  LoanEmiResult,
  RetirementFireInput,
  RetirementFireResult,
  TaxEstimatorInput,
  TaxEstimatorResult,
} from "@/types/chat";

const CURRENCY_LOCALES: Record<CurrencyCode, { locale: string; symbol: string }> = {
  USD: { locale: "en-US", symbol: "$" },
  INR: { locale: "en-IN", symbol: "₹" },
  EUR: { locale: "de-DE", symbol: "€" },
  GBP: { locale: "en-GB", symbol: "£" },
};

export function formatCurrency(amount: number, currency: CurrencyCode = "USD"): string {
  const cfg = CURRENCY_LOCALES[currency] ?? CURRENCY_LOCALES.USD;
  if (!Number.isFinite(amount)) return `${cfg.symbol}0`;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency,
    maximumFractionDigits: Math.abs(amount) >= 100 ? 0 : 2,
  }).format(amount);
}

export function formatCompactCurrency(
  amount: number,
  currency: CurrencyCode = "USD"
): string {
  const cfg = CURRENCY_LOCALES[currency] ?? CURRENCY_LOCALES.USD;
  if (!Number.isFinite(amount)) return `${cfg.symbol}0`;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function calculateCompoundSip(raw: CompoundSipInput): CompoundSipResult {
  const input = {
    initialAmount: clamp(raw.initialAmount, 0, 1e10),
    monthlyContribution: clamp(raw.monthlyContribution, 0, 1e8),
    annualReturnRate: clamp(raw.annualReturnRate, 0, 100),
    years: clamp(Math.round(raw.years), 1, 60),
    inflationRate: clamp(raw.inflationRate ?? 3, 0, 40),
    currency: raw.currency ?? "USD",
  };

  const monthlyRate = input.annualReturnRate / 100 / 12;
  const inflationDecimal = input.inflationRate / 100;
  let balance = input.initialAmount;
  let totalInvested = input.initialAmount;

  const yearlyBreakdown: CompoundSipResult["yearlyBreakdown"] = [];

  for (let year = 1; year <= input.years; year++) {
    for (let month = 1; month <= 12; month++) {
      balance = (balance + input.monthlyContribution) * (1 + monthlyRate);
      totalInvested += input.monthlyContribution;
    }
    const interest = Math.max(0, balance - totalInvested);
    const inflationAdjustedValue = balance / Math.pow(1 + inflationDecimal, year);
    yearlyBreakdown.push({
      year,
      invested: Math.round(totalInvested),
      interest: Math.round(interest),
      totalValue: Math.round(balance),
      inflationAdjustedValue: Math.round(inflationAdjustedValue),
    });
  }

  const finalValue = Math.round(balance);
  const roundedInvested = Math.round(totalInvested);
  const totalInterest = Math.max(0, finalValue - roundedInvested);
  const inflationAdjustedFinalValue = Math.round(
    balance / Math.pow(1 + inflationDecimal, input.years)
  );
  const wealthMultiplier =
    roundedInvested > 0 ? Number((finalValue / roundedInvested).toFixed(2)) : 1;

  return {
    tool: "compound_sip",
    input,
    totalInvested: roundedInvested,
    totalInterest,
    finalValue,
    inflationAdjustedFinalValue,
    wealthMultiplier,
    yearlyBreakdown,
  };
}

export function calculateLoanEmi(raw: LoanEmiInput): LoanEmiResult {
  const input = {
    principal: clamp(raw.principal, 100, 1e10),
    annualInterestRate: clamp(raw.annualInterestRate, 0, 50),
    tenureYears: clamp(Math.round(raw.tenureYears), 1, 40),
    currency: raw.currency ?? "USD",
  };

  const totalMonths = input.tenureYears * 12;
  const monthlyRate = input.annualInterestRate / 100 / 12;

  let monthlyEmi = 0;
  if (monthlyRate === 0) {
    monthlyEmi = input.principal / totalMonths;
  } else {
    const factor = Math.pow(1 + monthlyRate, totalMonths);
    monthlyEmi = (input.principal * monthlyRate * factor) / (factor - 1);
  }

  let balance = input.principal;
  const yearlySchedule: LoanEmiResult["yearlySchedule"] = [];

  for (let year = 1; year <= input.tenureYears; year++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    for (let m = 1; m <= 12; m++) {
      if (balance <= 0) break;
      const interestForMonth = balance * monthlyRate;
      const principalForMonth = Math.min(balance, monthlyEmi - interestForMonth);
      balance = Math.max(0, balance - principalForMonth);
      yearInterest += interestForMonth;
      yearPrincipal += principalForMonth;
    }
    yearlySchedule.push({
      year,
      principalPaid: Math.round(yearPrincipal),
      interestPaid: Math.round(yearInterest),
      remainingBalance: Math.round(balance),
    });
  }

  const totalPayment = Math.round(monthlyEmi * totalMonths);
  const totalInterest = Math.max(0, totalPayment - Math.round(input.principal));
  const interestPercentage =
    totalPayment > 0 ? Number(((totalInterest / totalPayment) * 100).toFixed(1)) : 0;

  return {
    tool: "loan_emi",
    input,
    monthlyEmi: Math.round(monthlyEmi),
    totalInterest,
    totalPayment,
    interestPercentage,
    yearlySchedule,
  };
}

export function calculateBudgetPlanner(raw: BudgetPlannerInput): BudgetPlannerResult {
  const monthlyIncome = clamp(raw.monthlyIncome, 100, 1e9);
  const currency = raw.currency ?? "USD";

  const needsAmount = clamp(
    raw.needsAmount ?? Math.round(monthlyIncome * 0.5),
    0,
    1e9
  );
  const wantsAmount = clamp(
    raw.wantsAmount ?? Math.round(monthlyIncome * 0.3),
    0,
    1e9
  );
  const savingsAmount = clamp(
    raw.savingsAmount ?? Math.max(0, monthlyIncome - needsAmount - wantsAmount),
    0,
    1e9
  );

  const pct = (v: number) => Number(((v / monthlyIncome) * 100).toFixed(1));
  const needsPct = pct(needsAmount);
  const wantsPct = pct(wantsAmount);
  const savingsPct = pct(savingsAmount);
  const totalPct = needsPct + wantsPct + savingsPct;
  const unallocated = Number(Math.max(0, 100 - totalPct).toFixed(1));

  let healthStatus: BudgetPlannerResult["healthStatus"] = "Balanced";
  if (totalPct > 100.5) {
    healthStatus = "Overspent";
  } else if (savingsPct >= 20 && needsPct <= 55) {
    healthStatus = "Optimal";
  } else if (savingsPct < 10 || needsPct > 65) {
    healthStatus = "Needs Attention";
  }

  return {
    tool: "budget_planner",
    input: {
      monthlyIncome: Math.round(monthlyIncome),
      needsAmount: Math.round(needsAmount),
      wantsAmount: Math.round(wantsAmount),
      savingsAmount: Math.round(savingsAmount),
      currency,
    },
    recommended: {
      needs: Math.round(monthlyIncome * 0.5),
      wants: Math.round(monthlyIncome * 0.3),
      savings: Math.round(monthlyIncome * 0.2),
    },
    percentages: {
      needs: needsPct,
      wants: wantsPct,
      savings: savingsPct,
      unallocated,
    },
    annualSavingsProjection: Math.round(savingsAmount * 12),
    sixMonthEmergencyTarget: Math.round(needsAmount * 6),
    healthStatus,
  };
}

export function calculateCagrGoal(raw: CagrGoalInput): CagrGoalResult {
  const initialValue = clamp(raw.initialValue, 1, 1e10);
  const targetValue = clamp(raw.targetValue, 1, 1e11);
  const years = clamp(Math.round(raw.years), 1, 60);
  const expectedAnnualReturn = clamp(raw.expectedAnnualReturn ?? 10, 0.5, 60);
  const currency = raw.currency ?? "USD";

  const requiredCagr = Number(
    ((Math.pow(targetValue / initialValue, 1 / years) - 1) * 100).toFixed(2)
  );
  const doublingYearsRule72 = Number((72 / expectedAnnualReturn).toFixed(1));

  // Future value of initialValue at expectedAnnualReturn
  const rMonthly = expectedAnnualReturn / 100 / 12;
  const months = years * 12;
  const compoundedInitial = initialValue * Math.pow(1 + rMonthly, months);
  const remainingGoal = Math.max(0, targetValue - compoundedInitial);
  const annuityFactor = (Math.pow(1 + rMonthly, months) - 1) / rMonthly;
  const requiredMonthlySip =
    remainingGoal > 0 && annuityFactor > 0
      ? Math.round(remainingGoal / annuityFactor)
      : 0;

  const scenarios = [
    { label: "Conservative (7%)", rate: 7 },
    { label: "Moderate (11%)", rate: 11 },
    { label: "Aggressive (15%)", rate: 15 },
  ].map((s) => ({
    label: s.label,
    rate: s.rate,
    projectedValue: Math.round(initialValue * Math.pow(1 + s.rate / 100, years)),
  }));

  return {
    tool: "cagr_goal",
    input: {
      initialValue: Math.round(initialValue),
      targetValue: Math.round(targetValue),
      years,
      expectedAnnualReturn,
      currency,
    },
    requiredCagr,
    doublingYearsRule72,
    requiredMonthlySip,
    projectedAtExpectedReturn: Math.round(compoundedInitial),
    scenarios,
  };
}

export interface GovtSchemePreset {
  id: GovtSchemeId;
  shortName: string;
  name: string;
  defaultRate: number;
  defaultTenure: number;
  minTenure: number;
  maxTenure: number;
  contributionMode: "annual" | "monthly" | "lumpsum";
  defaultAmountInr: number;
  defaultAmountOther: number;
  maxSliderInr: number;
  maxSliderOther: number;
  stepInr: number;
  stepOther: number;
  taxBenefit: string;
  lockInLabel: string;
  maxLimitNote: string;
}

export const GOVT_SCHEME_PRESETS: Record<GovtSchemeId, GovtSchemePreset> = {
  ppf: {
    id: "ppf",
    shortName: "PPF",
    name: "Public Provident Fund (PPF)",
    defaultRate: 7.1,
    defaultTenure: 15,
    minTenure: 15,
    maxTenure: 35,
    contributionMode: "annual",
    defaultAmountInr: 150000,
    defaultAmountOther: 2000,
    maxSliderInr: 150000,
    maxSliderOther: 25000,
    stepInr: 5000,
    stepOther: 250,
    taxBenefit: "EEE (80C + Tax-Free Maturity)",
    lockInLabel: "15 Years (5-yr extensions)",
    maxLimitNote: "Max ₹1.5L/year under Sec 80C",
  },
  ssy: {
    id: "ssy",
    shortName: "SSY",
    name: "Sukanya Samriddhi Yojana (SSY)",
    defaultRate: 8.2,
    defaultTenure: 21,
    minTenure: 21,
    maxTenure: 21,
    contributionMode: "annual",
    defaultAmountInr: 150000,
    defaultAmountOther: 2000,
    maxSliderInr: 150000,
    maxSliderOther: 25000,
    stepInr: 5000,
    stepOther: 250,
    taxBenefit: "EEE (80C + Tax-Free Maturity)",
    lockInLabel: "21 Yrs (15 yrs deposits)",
    maxLimitNote: "Girl child scheme; max ₹1.5L/year",
  },
  nps: {
    id: "nps",
    shortName: "NPS",
    name: "National Pension System (NPS)",
    defaultRate: 10,
    defaultTenure: 25,
    minTenure: 5,
    maxTenure: 40,
    contributionMode: "monthly",
    defaultAmountInr: 10000,
    defaultAmountOther: 400,
    maxSliderInr: 100000,
    maxSliderOther: 5000,
    stepInr: 1000,
    stepOther: 50,
    taxBenefit: "80CCD(1B) + 60% Tax-Free Exit",
    lockInLabel: "Till Age 60 (40% Annuity)",
    maxLimitNote: "Extra ₹50k deduction u/s 80CCD(1B)",
  },
  scss: {
    id: "scss",
    shortName: "SCSS",
    name: "Senior Citizens Savings Scheme",
    defaultRate: 8.2,
    defaultTenure: 5,
    minTenure: 5,
    maxTenure: 8,
    contributionMode: "lumpsum",
    defaultAmountInr: 1500000,
    defaultAmountOther: 50000,
    maxSliderInr: 3000000,
    maxSliderOther: 250000,
    stepInr: 50000,
    stepOther: 2500,
    taxBenefit: "Sec 80C Principal (Taxable Int.)",
    lockInLabel: "5 Yrs (Quarterly Payout)",
    maxLimitNote: "Age 60+; max ₹30L deposit",
  },
  nsc: {
    id: "nsc",
    shortName: "NSC",
    name: "National Savings Certificate (NSC)",
    defaultRate: 7.7,
    defaultTenure: 5,
    minTenure: 5,
    maxTenure: 5,
    contributionMode: "lumpsum",
    defaultAmountInr: 200000,
    defaultAmountOther: 10000,
    maxSliderInr: 2000000,
    maxSliderOther: 100000,
    stepInr: 10000,
    stepOther: 500,
    taxBenefit: "Sec 80C (Interest Reinvested)",
    lockInLabel: "5 Years Fixed Lock-in",
    maxLimitNote: "No upper cap; 80C up to ₹1.5L",
  },
  pomis: {
    id: "pomis",
    shortName: "PO MIS",
    name: "Post Office Monthly Income Scheme",
    defaultRate: 7.4,
    defaultTenure: 5,
    minTenure: 5,
    maxTenure: 5,
    contributionMode: "lumpsum",
    defaultAmountInr: 900000,
    defaultAmountOther: 25000,
    maxSliderInr: 1500000,
    maxSliderOther: 150000,
    stepInr: 25000,
    stepOther: 1000,
    taxBenefit: "Taxable Monthly Income (No TDS)",
    lockInLabel: "5 Yrs (Monthly Payout)",
    maxLimitNote: "Max ₹9L single / ₹15L joint",
  },
};

export function calculateGovtScheme(raw: GovtSchemeInput): GovtSchemeResult {
  const preset = GOVT_SCHEME_PRESETS[raw.scheme] ?? GOVT_SCHEME_PRESETS.ppf;
  const currency = raw.currency ?? "INR";
  const annualRate = clamp(raw.annualRate ?? preset.defaultRate, 1, 20);
  const tenureYears = clamp(
    Math.round(raw.tenureYears ?? preset.defaultTenure),
    preset.minTenure,
    preset.maxTenure
  );
  const maxContribution =
    currency === "INR" ? preset.maxSliderInr : preset.maxSliderOther * 2;
  const contributionAmount = clamp(raw.contributionAmount, 500, maxContribution);

  const r = annualRate / 100;
  const yearlyBreakdown: GovtSchemeResult["yearlyBreakdown"] = [];
  let balance = 0;
  let totalInvested = 0;
  let periodicPayout: GovtSchemeResult["periodicPayout"];
  let npsBreakdown: GovtSchemeResult["npsBreakdown"];

  if (preset.id === "ppf") {
    for (let yr = 1; yr <= tenureYears; yr++) {
      balance = (balance + contributionAmount) * (1 + r);
      totalInvested += contributionAmount;
      yearlyBreakdown.push({
        year: yr,
        invested: Math.round(totalInvested),
        interest: Math.max(0, Math.round(balance - totalInvested)),
        totalValue: Math.round(balance),
      });
    }
  } else if (preset.id === "ssy") {
    for (let yr = 1; yr <= tenureYears; yr++) {
      const annualDeposit = yr <= 15 ? contributionAmount : 0;
      balance = (balance + annualDeposit) * (1 + r);
      totalInvested += annualDeposit;
      yearlyBreakdown.push({
        year: yr,
        invested: Math.round(totalInvested),
        interest: Math.max(0, Math.round(balance - totalInvested)),
        totalValue: Math.round(balance),
      });
    }
  } else if (preset.id === "nps") {
    const monthlyRate = r / 12;
    for (let yr = 1; yr <= tenureYears; yr++) {
      for (let m = 1; m <= 12; m++) {
        balance = (balance + contributionAmount) * (1 + monthlyRate);
        totalInvested += contributionAmount;
      }
      yearlyBreakdown.push({
        year: yr,
        invested: Math.round(totalInvested),
        interest: Math.max(0, Math.round(balance - totalInvested)),
        totalValue: Math.round(balance),
      });
    }
    const lumpSum60 = Math.round(balance * 0.6);
    const annuity40 = Math.round(balance * 0.4);
    npsBreakdown = {
      lumpSum60,
      annuity40,
      estimatedMonthlyPension: Math.round((annuity40 * 0.06) / 12),
    };
  } else if (preset.id === "nsc") {
    totalInvested = contributionAmount;
    for (let yr = 1; yr <= tenureYears; yr++) {
      balance = contributionAmount * Math.pow(1 + r, yr);
      yearlyBreakdown.push({
        year: yr,
        invested: Math.round(totalInvested),
        interest: Math.max(0, Math.round(balance - totalInvested)),
        totalValue: Math.round(balance),
      });
    }
  } else {
    // SCSS (quarterly payout) and PO MIS (monthly payout)
    totalInvested = contributionAmount;
    const annualInterest = contributionAmount * r;
    for (let yr = 1; yr <= tenureYears; yr++) {
      const cumulativeInt = annualInterest * yr;
      yearlyBreakdown.push({
        year: yr,
        invested: Math.round(totalInvested),
        interest: Math.round(cumulativeInt),
        totalValue: Math.round(totalInvested + cumulativeInt),
      });
    }
    balance = totalInvested + annualInterest * tenureYears;
    periodicPayout =
      preset.id === "scss"
        ? { label: "Quarterly Payout", amount: Math.round(annualInterest / 4) }
        : { label: "Monthly Payout", amount: Math.round(annualInterest / 12) };
  }

  const maturityValue = Math.round(balance);
  const roundedInvested = Math.round(totalInvested);
  const totalInterest = Math.max(0, maturityValue - roundedInvested);

  return {
    tool: "govt_scheme",
    input: {
      scheme: preset.id,
      contributionAmount: Math.round(contributionAmount),
      annualRate,
      tenureYears,
      currency,
    },
    schemeName: preset.name,
    shortName: preset.shortName,
    contributionMode: preset.contributionMode,
    taxBenefit: preset.taxBenefit,
    lockInLabel: preset.lockInLabel,
    maxLimitNote: preset.maxLimitNote,
    totalInvested: roundedInvested,
    totalInterest,
    maturityValue,
    periodicPayout,
    npsBreakdown,
    yearlyBreakdown,
  };
}

export function calculateFdRd(raw: FdRdInput): FdRdResult {
  const currency = raw.currency ?? "USD";
  const compounding = raw.compounding ?? "quarterly";
  const seniorCitizen = Boolean(raw.seniorCitizen);
  const annualRate = clamp(raw.annualRate, 0.5, 20);
  const effectiveRate = Number(
    (annualRate + (seniorCitizen ? 0.5 : 0)).toFixed(2)
  );
  const tenureMonths = clamp(Math.round(raw.tenureMonths), 3, 180);
  const amount = clamp(raw.amount, 100, 1e9);

  const periodsPerYear =
    compounding === "monthly" ? 12 : compounding === "quarterly" ? 4 : 1;
  const rDecimal = effectiveRate / 100;
  const years = tenureMonths / 12;

  let investedAmount = 0;
  let maturityAmount = 0;

  if (raw.mode === "fd") {
    investedAmount = amount;
    maturityAmount =
      amount * Math.pow(1 + rDecimal / periodsPerYear, periodsPerYear * years);
  } else {
    // Recurring Deposit compounded at selected frequency
    investedAmount = amount * tenureMonths;
    for (let m = 0; m < tenureMonths; m++) {
      const remainingYears = (tenureMonths - m) / 12;
      maturityAmount +=
        amount *
        Math.pow(1 + rDecimal / periodsPerYear, periodsPerYear * remainingYears);
    }
  }

  const roundedInvested = Math.round(investedAmount);
  const roundedMaturity = Math.round(maturityAmount);
  const interestEarned = Math.max(0, roundedMaturity - roundedInvested);
  const effectiveAnnualYield = Number(
    ((Math.pow(1 + rDecimal / periodsPerYear, periodsPerYear) - 1) * 100).toFixed(2)
  );

  return {
    tool: "fd_rd",
    input: {
      mode: raw.mode,
      amount: Math.round(amount),
      annualRate,
      tenureMonths,
      compounding,
      seniorCitizen,
      currency,
    },
    effectiveRate,
    investedAmount: roundedInvested,
    interestEarned,
    maturityAmount: roundedMaturity,
    effectiveAnnualYield,
  };
}

function computeProgressiveSlabs(
  taxable: number,
  slabs: Array<{ upTo: number; rate: number }>
): number {
  let tax = 0;
  let prev = 0;
  for (const slab of slabs) {
    if (taxable <= prev) break;
    const slice = Math.min(taxable, slab.upTo) - prev;
    tax += slice * slab.rate;
    prev = slab.upTo;
  }
  return tax;
}

export function calculateTaxEstimator(
  raw: TaxEstimatorInput
): TaxEstimatorResult {
  const currency = raw.currency ?? "INR";
  const annualIncome = clamp(raw.annualIncome, 1000, 1e9);
  const deductions80C = clamp(raw.deductions80C ?? 150000, 0, 150000);
  const deductions80D = clamp(raw.deductions80D ?? 25000, 0, 100000);
  const nps80CCD = clamp(raw.nps80CCD ?? 0, 0, 50000);
  const otherDeductions = clamp(raw.otherDeductions ?? 0, 0, 1e8);

  if (currency === "INR") {
    // India FY 2025-26 New Regime vs Old Regime
    const newTaxable = Math.max(0, annualIncome - 75000);
    let newBaseTax = 0;
    if (newTaxable > 1200000) {
      newBaseTax = computeProgressiveSlabs(newTaxable, [
        { upTo: 400000, rate: 0 },
        { upTo: 800000, rate: 0.05 },
        { upTo: 1200000, rate: 0.1 },
        { upTo: 1600000, rate: 0.15 },
        { upTo: 2000000, rate: 0.2 },
        { upTo: 2400000, rate: 0.25 },
        { upTo: Infinity, rate: 0.3 },
      ]);
      // Marginal relief near ₹12L threshold
      newBaseTax = Math.min(newBaseTax, newTaxable - 1200000);
    }
    const newRegimeTax = Math.round(newBaseTax * 1.04);

    const oldTotalDeductions =
      50000 + deductions80C + deductions80D + nps80CCD + otherDeductions;
    const oldTaxable = Math.max(0, annualIncome - oldTotalDeductions);
    let oldBaseTax = 0;
    if (oldTaxable > 500000) {
      oldBaseTax = computeProgressiveSlabs(oldTaxable, [
        { upTo: 250000, rate: 0 },
        { upTo: 500000, rate: 0.05 },
        { upTo: 1000000, rate: 0.2 },
        { upTo: Infinity, rate: 0.3 },
      ]);
    }
    const oldRegimeTax = Math.round(oldBaseTax * 1.04);

    const recommendedRegime =
      newRegimeTax <= oldRegimeTax ? "New Regime" : "Old Regime";
    const bestTax = Math.min(newRegimeTax, oldRegimeTax);
    const taxSavings = Math.abs(newRegimeTax - oldRegimeTax);
    const annualTakeHome = Math.max(0, Math.round(annualIncome - bestTax));

    return {
      tool: "tax_estimator",
      input: {
        annualIncome: Math.round(annualIncome),
        deductions80C,
        deductions80D,
        nps80CCD,
        otherDeductions,
        currency,
      },
      mode: "india_regimes",
      recommendedRegime,
      newRegimeTax,
      oldRegimeTax,
      taxSavings,
      effectiveTaxRate: Number(((bestTax / annualIncome) * 100).toFixed(1)),
      monthlyTakeHome: Math.round(annualTakeHome / 12),
      annualTakeHome,
    };
  }

  // Standard progressive bracket estimate for USD/EUR/GBP
  const stdDeduction = 14600;
  const preTaxDeductions = Math.min(annualIncome, stdDeduction + otherDeductions);
  const taxable = Math.max(0, annualIncome - preTaxDeductions);
  const estTax = Math.round(
    computeProgressiveSlabs(taxable, [
      { upTo: 11600, rate: 0.1 },
      { upTo: 47150, rate: 0.12 },
      { upTo: 100525, rate: 0.22 },
      { upTo: 191950, rate: 0.24 },
      { upTo: 243725, rate: 0.32 },
      { upTo: Infinity, rate: 0.35 },
    ])
  );
  const annualTakeHome = Math.max(0, Math.round(annualIncome - estTax));

  return {
    tool: "tax_estimator",
    input: {
      annualIncome: Math.round(annualIncome),
      deductions80C: 0,
      deductions80D: 0,
      nps80CCD: 0,
      otherDeductions,
      currency,
    },
    mode: "standard_brackets",
    recommendedRegime: "Standard Brackets",
    newRegimeTax: estTax,
    oldRegimeTax: estTax,
    taxSavings: 0,
    effectiveTaxRate: Number(((estTax / annualIncome) * 100).toFixed(1)),
    monthlyTakeHome: Math.round(annualTakeHome / 12),
    annualTakeHome,
  };
}

export function calculateRetirementFire(
  raw: RetirementFireInput
): RetirementFireResult {
  const currency = raw.currency ?? "USD";
  const currentAge = clamp(Math.round(raw.currentAge), 18, 70);
  const retirementAge = clamp(Math.round(raw.retirementAge), currentAge + 1, 80);
  const yearsToRetire = retirementAge - currentAge;
  const monthlyExpense = clamp(raw.monthlyExpense, 200, 1e8);
  const currentSavings = clamp(raw.currentSavings, 0, 1e10);
  const monthlySavings = clamp(raw.monthlySavings, 0, 1e8);
  const expectedReturn = clamp(raw.expectedReturn ?? 10, 2, 25);
  const inflationRate = clamp(
    raw.inflationRate ?? (currency === "INR" ? 6 : 3),
    0,
    15
  );

  const futureMonthlyExpense =
    monthlyExpense * Math.pow(1 + inflationRate / 100, yearsToRetire);
  // 25x annual expenses (4% safe withdrawal rate)
  const fireTargetCorpus = Math.round(futureMonthlyExpense * 12 * 25);

  const rMonthly = expectedReturn / 100 / 12;
  const months = yearsToRetire * 12;
  let projected = currentSavings;
  for (let m = 0; m < months; m++) {
    projected = (projected + monthlySavings) * (1 + rMonthly);
  }
  const projectedCorpus = Math.round(projected);
  const surplusOrGap = projectedCorpus - fireTargetCorpus;
  const readinessPct =
    fireTargetCorpus > 0
      ? Number(Math.min(200, (projectedCorpus / fireTargetCorpus) * 100).toFixed(1))
      : 100;

  const compoundedCurrent = currentSavings * Math.pow(1 + rMonthly, months);
  const remainingTarget = Math.max(0, fireTargetCorpus - compoundedCurrent);
  const annuityFactor = (Math.pow(1 + rMonthly, months) - 1) / rMonthly;
  const requiredMonthlySavings =
    remainingTarget > 0 && annuityFactor > 0
      ? Math.round(remainingTarget / annuityFactor)
      : 0;

  return {
    tool: "retirement_fire",
    input: {
      currentAge,
      retirementAge,
      monthlyExpense: Math.round(monthlyExpense),
      currentSavings: Math.round(currentSavings),
      monthlySavings: Math.round(monthlySavings),
      expectedReturn,
      inflationRate,
      currency,
    },
    yearsToRetire,
    futureMonthlyExpense: Math.round(futureMonthlyExpense),
    fireTargetCorpus,
    projectedCorpus,
    surplusOrGap,
    readinessPct,
    requiredMonthlySavings,
    safeMonthlyWithdrawal: Math.round((projectedCorpus * 0.04) / 12),
  };
}

/**
 * Parses natural-language user prompts to detect finance tool intent and extract numeric inputs
 * for both deterministic fallback mode and quick natural-language finance execution.
 */
export function detectAndRunFinanceTool(
  prompt: string,
  defaultCurrency: CurrencyCode = "USD"
): FinanceToolResult | null {
  const lower = prompt.toLowerCase();

  const detectCurrency = (): CurrencyCode => {
    if (lower.includes("₹") || /\binr\b|\brupee|\blakh|\bcrore/i.test(lower)) {
      return "INR";
    }
    if (lower.includes("€") || /\beur\b|\beuro/i.test(lower)) return "EUR";
    if (lower.includes("£") || /\bgbp\b|\bpound/i.test(lower)) return "GBP";
    if (lower.includes("$") || /\busd\b|\bdollar/i.test(lower)) return "USD";
    return defaultCurrency;
  };

  const currency = detectCurrency();

  const extractNumberBefore = (patterns: RegExp[], fallback: number): number => {
    for (const re of patterns) {
      const m = prompt.match(re);
      if (m && m[1]) {
        const cleaned = m[1].replace(/,/g, "");
        let num = parseFloat(cleaned);
        if (Number.isFinite(num)) {
          const suffix = (m[2] ?? "").toLowerCase();
          if (suffix === "k") num *= 1_000;
          if (suffix === "m") num *= 1_000_000;
          if (suffix === "l" || suffix === "lakh" || suffix === "lakhs") num *= 100_000;
          return num;
        }
      }
    }
    return fallback;
  };

  // 0. Government Schemes (PPF, SSY, NPS, SCSS, NSC, PO MIS)
  if (
    /\/scheme\b|\b(ppf|public provident fund|ssy|sukanya|nps|national pension|scss|senior citizen|nsc|pomis|po mis|post office mis|govt scheme|government scheme)\b/i.test(
      lower
    )
  ) {
    let scheme: GovtSchemeId = "ppf";
    if (/\b(ssy|sukanya)\b/i.test(lower)) scheme = "ssy";
    else if (/\b(nps|national pension)\b/i.test(lower)) scheme = "nps";
    else if (/\b(scss|senior citizen)\b/i.test(lower)) scheme = "scss";
    else if (/\b(nsc|savings certificate)\b/i.test(lower)) scheme = "nsc";
    else if (/\b(pomis|po mis|post office mis|monthly income scheme)\b/i.test(lower)) {
      scheme = "pomis";
    }

    const preset = GOVT_SCHEME_PRESETS[scheme];
    const schemeCurrency: CurrencyCode =
      lower.includes("$") || /\busd\b/i.test(lower)
        ? "USD"
        : lower.includes("€") || /\beur\b/i.test(lower)
        ? "EUR"
        : lower.includes("£") || /\bgbp\b/i.test(lower)
        ? "GBP"
        : "INR";
    const defaultAmt =
      schemeCurrency === "INR" ? preset.defaultAmountInr : preset.defaultAmountOther;
    const contributionAmount = extractNumberBefore(
      [
        /(?:invest|deposit|contribute|amount|of|for|ppf|ssy|nps|scss|nsc|pomis)\s*(?:is|of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
        /[$₹€£]\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      defaultAmt
    );
    const tenureYears = extractNumberBefore(
      [/(\d+)\s*(?:years?|yrs?|yr)\b/i],
      preset.defaultTenure
    );
    const annualRate = extractNumberBefore([/([\d.]+)\s*%/i], preset.defaultRate);

    return calculateGovtScheme({
      scheme,
      contributionAmount,
      annualRate,
      tenureYears,
      currency: schemeCurrency,
    });
  }

  // 0b. Fixed Deposit / Recurring Deposit
  if (/\b(fd|fixed deposit|rd|recurring deposit|term deposit|cd)\b/i.test(lower)) {
    const mode: "fd" | "rd" = /\b(rd|recurring deposit)\b/i.test(lower) ? "rd" : "fd";
    const defaultAmt =
      mode === "fd"
        ? currency === "INR"
          ? 500000
          : 25000
        : currency === "INR"
        ? 10000
        : 500;
    const amount = extractNumberBefore(
      [
        /(?:fd|rd|deposit|amount|of|for)\s*(?:is|of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
        /[$₹€£]\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      defaultAmt
    );
    const annualRate = extractNumberBefore([/([\d.]+)\s*%/i], currency === "INR" ? 7.25 : 4.75);
    const yrs = extractNumberBefore([/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|yr)\b/i], 0);
    const mos = extractNumberBefore([/(\d+)\s*(?:months?|mos?|mo)\b/i], 0);
    const tenureMonths = yrs > 0 ? Math.round(yrs * 12) : mos > 0 ? mos : 36;
    const seniorCitizen = /\b(senior|60\+|elderly)\b/i.test(lower);

    return calculateFdRd({
      mode,
      amount,
      annualRate,
      tenureMonths,
      compounding: "quarterly",
      seniorCitizen,
      currency,
    });
  }

  // 0c. Income Tax Estimator
  if (/\b(income tax|tax regime|new regime|old regime|80c|taxable|tax calculator|tax)\b/i.test(lower)) {
    const taxCurrency: CurrencyCode =
      lower.includes("$") || /\busd\b/i.test(lower)
        ? "USD"
        : lower.includes("€") || /\beur\b/i.test(lower)
        ? "EUR"
        : lower.includes("£") || /\bgbp\b/i.test(lower)
        ? "GBP"
        : /\b(regime|80c|80d|lakh|inr|₹)\b/i.test(lower)
        ? "INR"
        : currency;
    const annualIncome = extractNumberBefore(
      [
        /(?:income|salary|ctc|package|earn|on|of)\s*(?:is|of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
        /[$₹€£]\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      taxCurrency === "INR" ? 1500000 : 95000
    );
    return calculateTaxEstimator({
      annualIncome,
      currency: taxCurrency,
    });
  }

  // 0d. Retirement & FIRE Planner
  if (/\b(fire|retire|retirement|corpus|financial independence)\b/i.test(lower)) {
    const monthlyExpense = extractNumberBefore(
      [
        /(?:expense|expenses|spend|spending|monthly)\s*(?:is|of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      currency === "INR" ? 60000 : 4000
    );
    const currentSavings = extractNumberBefore(
      [
        /(?:savings|saved|corpus|portfolio|have)\s*(?:is|of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      currency === "INR" ? 1000000 : 50000
    );
    return calculateRetirementFire({
      currentAge: 30,
      retirementAge: 50,
      monthlyExpense,
      currentSavings,
      monthlySavings: currency === "INR" ? 40000 : 1500,
      expectedReturn: 11,
      inflationRate: currency === "INR" ? 6 : 3,
      currency,
    });
  }

  // 1. Loan / EMI / Mortgage
  if (/\b(emi|loan|mortgage|amortization|home loan|car loan)\b/i.test(lower)) {
    const principal = extractNumberBefore(
      [
        /(?:loan|principal|mortgage|amount|of|for)\s*(?:is|of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
        /[$₹€£]\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      currency === "INR" ? 2500000 : 250000
    );
    const annualInterestRate = extractNumberBefore(
      [
        /([\d.]+)\s*%/i,
        /(?:rate|interest|at)\s*(?:of|:)?\s*([\d.]+)/i,
      ],
      8.5
    );
    const tenureYears = extractNumberBefore(
      [/(\d+(?:\.\d+)?)\s*(?:years?|yrs?|yr)\b/i],
      20
    );
    return calculateLoanEmi({
      principal,
      annualInterestRate,
      tenureYears,
      currency,
    });
  }

  // 2. Budget / 50-30-20
  if (/\b(budget|50\/30\/20|50-30-20|cashflow|expense|expenses|salary split)\b/i.test(lower)) {
    const monthlyIncome = extractNumberBefore(
      [
        /(?:income|salary|earn|make|budget|for)\s*(?:of|is|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
        /[$₹€£]\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      currency === "INR" ? 100000 : 6000
    );
    return calculateBudgetPlanner({
      monthlyIncome,
      currency,
    });
  }

  // 3. CAGR / Goal / Rule of 72
  if (/\b(cagr|goal|double|rule of 72|roi|target wealth)\b/i.test(lower)) {
    const nums = [...prompt.matchAll(/[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/gi)]
      .map((m) => {
        let v = parseFloat(m[1].replace(/,/g, ""));
        const s = (m[2] ?? "").toLowerCase();
        if (s === "k") v *= 1_000;
        if (s === "m") v *= 1_000_000;
        if (s === "l" || s === "lakh" || s === "lakhs") v *= 100_000;
        return v;
      })
      .filter((n) => Number.isFinite(n) && n >= 100);

    const initialValue = nums[0] ?? (currency === "INR" ? 100000 : 10000);
    const targetValue =
      nums[1] && nums[1] > initialValue
        ? nums[1]
        : initialValue * 5;
    const years = extractNumberBefore([/(\d+)\s*(?:years?|yrs?|yr)\b/i], 10);
    const expectedAnnualReturn = extractNumberBefore([/([\d.]+)\s*%/i], 12);
    return calculateCagrGoal({
      initialValue,
      targetValue,
      years,
      expectedAnnualReturn,
      currency,
    });
  }

  // 4. Compound Interest / SIP / Investment growth
  if (
    /\b(sip|compound|interest|invest|investment|wealth|portfolio|dca|savings growth)\b/i.test(
      lower
    )
  ) {
    const monthlyContribution = extractNumberBefore(
      [
        /(?:sip|monthly|per month|\/mo|contribute)\s*(?:of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
        /[$₹€£]\s*([\d,.]+)\s*(k|m|lakhs?|l)?\s*(?:per month|monthly|\/mo)/i,
      ],
      currency === "INR" ? 15000 : 500
    );
    const initialAmount = extractNumberBefore(
      [
        /(?:initial|lump ?sum|starting|with)\s*(?:of|:)?\s*[$₹€£]?\s*([\d,.]+)\s*(k|m|lakhs?|l)?/i,
      ],
      currency === "INR" ? 100000 : 5000
    );
    const annualReturnRate = extractNumberBefore(
      [/([\d.]+)\s*%/i, /(?:at|return)\s*(?:of|:)?\s*([\d.]+)/i],
      12
    );
    const years = extractNumberBefore([/(\d+)\s*(?:years?|yrs?|yr)\b/i], 10);
    return calculateCompoundSip({
      initialAmount,
      monthlyContribution,
      annualReturnRate,
      years,
      inflationRate: currency === "INR" ? 6 : 3,
      currency,
    });
  }

  return null;
}
