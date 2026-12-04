export type Role = "user" | "assistant" | "system";

export type FinanceToolType =
  | "compound_sip"
  | "loan_emi"
  | "budget_planner"
  | "cagr_goal"
  | "govt_scheme"
  | "fd_rd"
  | "tax_estimator"
  | "retirement_fire";

export type CurrencyCode = "USD" | "INR" | "EUR" | "GBP";

export interface CompoundSipInput {
  initialAmount: number;
  monthlyContribution: number;
  annualReturnRate: number;
  years: number;
  inflationRate?: number;
  currency?: CurrencyCode;
}

export interface CompoundSipYearPoint {
  year: number;
  invested: number;
  interest: number;
  totalValue: number;
  inflationAdjustedValue: number;
}

export interface CompoundSipResult {
  tool: "compound_sip";
  input: Required<CompoundSipInput>;
  totalInvested: number;
  totalInterest: number;
  finalValue: number;
  inflationAdjustedFinalValue: number;
  wealthMultiplier: number;
  yearlyBreakdown: CompoundSipYearPoint[];
}

export interface LoanEmiInput {
  principal: number;
  annualInterestRate: number;
  tenureYears: number;
  currency?: CurrencyCode;
}

export interface LoanYearPoint {
  year: number;
  principalPaid: number;
  interestPaid: number;
  remainingBalance: number;
}

export interface LoanEmiResult {
  tool: "loan_emi";
  input: Required<LoanEmiInput>;
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  interestPercentage: number;
  yearlySchedule: LoanYearPoint[];
}

export interface BudgetPlannerInput {
  monthlyIncome: number;
  needsAmount?: number;
  wantsAmount?: number;
  savingsAmount?: number;
  currency?: CurrencyCode;
}

export interface BudgetPlannerResult {
  tool: "budget_planner";
  input: {
    monthlyIncome: number;
    needsAmount: number;
    wantsAmount: number;
    savingsAmount: number;
    currency: CurrencyCode;
  };
  recommended: {
    needs: number;
    wants: number;
    savings: number;
  };
  percentages: {
    needs: number;
    wants: number;
    savings: number;
    unallocated: number;
  };
  annualSavingsProjection: number;
  sixMonthEmergencyTarget: number;
  healthStatus: "Optimal" | "Balanced" | "Needs Attention" | "Overspent";
}

export interface CagrGoalInput {
  initialValue: number;
  targetValue: number;
  years: number;
  expectedAnnualReturn?: number;
  currency?: CurrencyCode;
}

export interface CagrGoalResult {
  tool: "cagr_goal";
  input: Required<CagrGoalInput>;
  requiredCagr: number;
  doublingYearsRule72: number;
  requiredMonthlySip: number;
  projectedAtExpectedReturn: number;
  scenarios: Array<{
    label: string;
    rate: number;
    projectedValue: number;
  }>;
}

export type GovtSchemeId = "ppf" | "ssy" | "nps" | "scss" | "nsc" | "pomis";

export interface GovtSchemeInput {
  scheme: GovtSchemeId;
  contributionAmount: number;
  annualRate?: number;
  tenureYears?: number;
  currency?: CurrencyCode;
}

export interface GovtSchemeYearPoint {
  year: number;
  invested: number;
  interest: number;
  totalValue: number;
}

export interface GovtSchemeResult {
  tool: "govt_scheme";
  input: {
    scheme: GovtSchemeId;
    contributionAmount: number;
    annualRate: number;
    tenureYears: number;
    currency: CurrencyCode;
  };
  schemeName: string;
  shortName: string;
  contributionMode: "annual" | "monthly" | "lumpsum";
  taxBenefit: string;
  lockInLabel: string;
  maxLimitNote: string;
  totalInvested: number;
  totalInterest: number;
  maturityValue: number;
  periodicPayout?: {
    label: string;
    amount: number;
  };
  npsBreakdown?: {
    lumpSum60: number;
    annuity40: number;
    estimatedMonthlyPension: number;
  };
  yearlyBreakdown: GovtSchemeYearPoint[];
}

export interface FdRdInput {
  mode: "fd" | "rd";
  amount: number;
  annualRate: number;
  tenureMonths: number;
  compounding?: "monthly" | "quarterly" | "yearly";
  seniorCitizen?: boolean;
  currency?: CurrencyCode;
}

export interface FdRdResult {
  tool: "fd_rd";
  input: {
    mode: "fd" | "rd";
    amount: number;
    annualRate: number;
    tenureMonths: number;
    compounding: "monthly" | "quarterly" | "yearly";
    seniorCitizen: boolean;
    currency: CurrencyCode;
  };
  effectiveRate: number;
  investedAmount: number;
  interestEarned: number;
  maturityAmount: number;
  effectiveAnnualYield: number;
}

export interface TaxEstimatorInput {
  annualIncome: number;
  deductions80C?: number;
  deductions80D?: number;
  nps80CCD?: number;
  otherDeductions?: number;
  currency?: CurrencyCode;
}

export interface TaxEstimatorResult {
  tool: "tax_estimator";
  input: Required<TaxEstimatorInput>;
  mode: "india_regimes" | "standard_brackets";
  recommendedRegime: "New Regime" | "Old Regime" | "Standard Brackets";
  newRegimeTax: number;
  oldRegimeTax: number;
  taxSavings: number;
  effectiveTaxRate: number;
  monthlyTakeHome: number;
  annualTakeHome: number;
}

export interface RetirementFireInput {
  currentAge: number;
  retirementAge: number;
  monthlyExpense: number;
  currentSavings: number;
  monthlySavings: number;
  expectedReturn?: number;
  inflationRate?: number;
  currency?: CurrencyCode;
}

export interface RetirementFireResult {
  tool: "retirement_fire";
  input: Required<RetirementFireInput>;
  yearsToRetire: number;
  futureMonthlyExpense: number;
  fireTargetCorpus: number;
  projectedCorpus: number;
  surplusOrGap: number;
  readinessPct: number;
  requiredMonthlySavings: number;
  safeMonthlyWithdrawal: number;
}

export type FinanceToolResult =
  | CompoundSipResult
  | LoanEmiResult
  | BudgetPlannerResult
  | CagrGoalResult
  | GovtSchemeResult
  | FdRdResult
  | TaxEstimatorResult
  | RetirementFireResult;

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  financeTools?: FinanceToolResult[];
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  model: ModelId;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export type ModelId =
  | "gpt-4o"
  | "gpt-4o-mini"
  | "o3-mini"
  | "gemini-3.5-flash-lite";

export interface ModelOption {
  id: ModelId;
  name: string;
  description: string;
  badge?: string;
}

export interface ApiSettings {
  provider: "auto" | "openai" | "gemini" | "simulated";
  openaiKey: string;
  geminiKey: string;
  defaultCurrency: CurrencyCode;
}
