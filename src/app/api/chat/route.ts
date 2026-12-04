import { NextRequest } from "next/server";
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
import {
  formatFinanceSummaryMarkdown,
  generateSimulatedResponse,
} from "@/lib/chat-fallback";
import type {
  ApiSettings,
  CurrencyCode,
  FinanceToolResult,
  ModelId,
} from "@/types/chat";

interface IncomingMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  model?: ModelId;
  settings?: Partial<ApiSettings>;
}

const SYSTEM_PROMPT = `You are ChatGPT, a helpful, concise, and accurate AI assistant with integrated personal finance tools.
Format responses in clean GitHub-Flavored Markdown with code blocks (including language tags) and concise tables where useful.
When the user asks financial calculation questions (government savings schemes like PPF/SSY/NPS/SCSS/NSC/PO MIS, FD/RD, income tax regimes, retirement/FIRE planning, SIP/compound interest, loan/mortgage EMI, monthly budget 50/30/20, CAGR/goal planning), prefer invoking the provided finance tools so the UI can render interactive charts and calculators alongside your explanation.`;

const OPENAI_TOOLS = [
  {
    type: "function",
    function: {
      name: "calculate_compound_sip",
      description:
        "Calculate compound interest and monthly SIP investment growth over time.",
      parameters: {
        type: "object",
        properties: {
          initialAmount: { type: "number", description: "Initial lump-sum investment" },
          monthlyContribution: { type: "number", description: "Monthly recurring contribution" },
          annualReturnRate: { type: "number", description: "Expected annual return percentage (e.g., 12 for 12%)" },
          years: { type: "number", description: "Investment duration in years" },
          inflationRate: { type: "number", description: "Optional annual inflation percentage" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["initialAmount", "monthlyContribution", "annualReturnRate", "years"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_loan_emi",
      description: "Calculate monthly loan or mortgage EMI and yearly amortization schedule.",
      parameters: {
        type: "object",
        properties: {
          principal: { type: "number", description: "Total loan principal amount" },
          annualInterestRate: { type: "number", description: "Annual interest rate percentage" },
          tenureYears: { type: "number", description: "Loan tenure in years" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["principal", "annualInterestRate", "tenureYears"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "plan_budget",
      description: "Create a 50/30/20 monthly cashflow budget and emergency fund plan.",
      parameters: {
        type: "object",
        properties: {
          monthlyIncome: { type: "number", description: "Monthly net income" },
          needsAmount: { type: "number", description: "Monthly essential needs spending" },
          wantsAmount: { type: "number", description: "Monthly discretionary wants spending" },
          savingsAmount: { type: "number", description: "Monthly savings & investments" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["monthlyIncome"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_cagr_goal",
      description: "Calculate required CAGR, Rule of 72 doubling time, and monthly SIP needed to reach a target wealth goal.",
      parameters: {
        type: "object",
        properties: {
          initialValue: { type: "number", description: "Starting portfolio or amount" },
          targetValue: { type: "number", description: "Target goal value" },
          years: { type: "number", description: "Years to reach goal" },
          expectedAnnualReturn: { type: "number", description: "Expected annual return %" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["initialValue", "targetValue", "years"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_govt_scheme",
      description:
        "Calculate maturity corpus, interest, and payouts for government savings schemes: PPF, SSY (Sukanya Samriddhi), NPS, SCSS (Senior Citizens), NSC, and Post Office MIS.",
      parameters: {
        type: "object",
        properties: {
          scheme: {
            type: "string",
            enum: ["ppf", "ssy", "nps", "scss", "nsc", "pomis"],
            description: "Government scheme identifier",
          },
          contributionAmount: {
            type: "number",
            description: "Annual deposit (PPF/SSY), monthly deposit (NPS), or lump sum (SCSS/NSC/POMIS)",
          },
          annualRate: { type: "number", description: "Optional override interest rate %" },
          tenureYears: { type: "number", description: "Optional tenure in years" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["scheme", "contributionAmount"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_fd_rd",
      description: "Calculate Fixed Deposit (FD) or Recurring Deposit (RD) maturity and effective annual yield.",
      parameters: {
        type: "object",
        properties: {
          mode: { type: "string", enum: ["fd", "rd"] },
          amount: { type: "number", description: "Lump sum for FD or monthly deposit for RD" },
          annualRate: { type: "number", description: "Base annual interest rate %" },
          tenureMonths: { type: "number", description: "Deposit tenure in months" },
          compounding: { type: "string", enum: ["monthly", "quarterly", "yearly"] },
          seniorCitizen: { type: "boolean" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["mode", "amount", "annualRate", "tenureMonths"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_tax_estimator",
      description: "Estimate annual income tax (including New vs Old regime comparison for INR) and monthly take-home pay.",
      parameters: {
        type: "object",
        properties: {
          annualIncome: { type: "number", description: "Gross annual income" },
          deductions80C: { type: "number", description: "Section 80C deductions (up to 150000 for INR)" },
          deductions80D: { type: "number", description: "Section 80D health insurance deduction" },
          nps80CCD: { type: "number", description: "NPS 80CCD(1B) deduction" },
          otherDeductions: { type: "number", description: "Other pre-tax deductions" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["annualIncome"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "calculate_retirement_fire",
      description: "Calculate FIRE target corpus (25x annual expenses), projected corpus, and required monthly savings.",
      parameters: {
        type: "object",
        properties: {
          currentAge: { type: "number" },
          retirementAge: { type: "number" },
          monthlyExpense: { type: "number" },
          currentSavings: { type: "number" },
          monthlySavings: { type: "number" },
          expectedReturn: { type: "number" },
          inflationRate: { type: "number" },
          currency: { type: "string", enum: ["USD", "INR", "EUR", "GBP"] },
        },
        required: ["currentAge", "retirementAge", "monthlyExpense", "currentSavings", "monthlySavings"],
      },
    },
  },
];

function executeNamedFinanceTool(
  name: string,
  args: Record<string, unknown>,
  defaultCurrency: CurrencyCode
): FinanceToolResult | null {
  const currency = (args.currency as CurrencyCode | undefined) ?? defaultCurrency;
  switch (name) {
    case "calculate_compound_sip":
      return calculateCompoundSip({
        initialAmount: Number(args.initialAmount ?? 0),
        monthlyContribution: Number(args.monthlyContribution ?? 0),
        annualReturnRate: Number(args.annualReturnRate ?? 10),
        years: Number(args.years ?? 10),
        inflationRate:
          args.inflationRate !== undefined ? Number(args.inflationRate) : undefined,
        currency,
      });
    case "calculate_loan_emi":
      return calculateLoanEmi({
        principal: Number(args.principal ?? 100000),
        annualInterestRate: Number(args.annualInterestRate ?? 8),
        tenureYears: Number(args.tenureYears ?? 20),
        currency,
      });
    case "plan_budget":
      return calculateBudgetPlanner({
        monthlyIncome: Number(args.monthlyIncome ?? 5000),
        needsAmount:
          args.needsAmount !== undefined ? Number(args.needsAmount) : undefined,
        wantsAmount:
          args.wantsAmount !== undefined ? Number(args.wantsAmount) : undefined,
        savingsAmount:
          args.savingsAmount !== undefined ? Number(args.savingsAmount) : undefined,
        currency,
      });
    case "calculate_cagr_goal":
      return calculateCagrGoal({
        initialValue: Number(args.initialValue ?? 10000),
        targetValue: Number(args.targetValue ?? 50000),
        years: Number(args.years ?? 10),
        expectedAnnualReturn:
          args.expectedAnnualReturn !== undefined
            ? Number(args.expectedAnnualReturn)
            : 10,
        currency,
      });
    case "calculate_govt_scheme":
      return calculateGovtScheme({
        scheme:
          (args.scheme as "ppf" | "ssy" | "nps" | "scss" | "nsc" | "pomis") ??
          "ppf",
        contributionAmount: Number(
          args.contributionAmount ?? (currency === "INR" ? 150000 : 2000)
        ),
        annualRate:
          args.annualRate !== undefined ? Number(args.annualRate) : undefined,
        tenureYears:
          args.tenureYears !== undefined ? Number(args.tenureYears) : undefined,
        currency: args.currency ? currency : "INR",
      });
    case "calculate_fd_rd":
      return calculateFdRd({
        mode: (args.mode as "fd" | "rd") ?? "fd",
        amount: Number(args.amount ?? (currency === "INR" ? 500000 : 25000)),
        annualRate: Number(args.annualRate ?? 7.25),
        tenureMonths: Number(args.tenureMonths ?? 36),
        compounding:
          (args.compounding as "monthly" | "quarterly" | "yearly") ?? "quarterly",
        seniorCitizen: Boolean(args.seniorCitizen),
        currency,
      });
    case "calculate_tax_estimator":
      return calculateTaxEstimator({
        annualIncome: Number(
          args.annualIncome ?? (currency === "INR" ? 1500000 : 95000)
        ),
        deductions80C:
          args.deductions80C !== undefined ? Number(args.deductions80C) : undefined,
        deductions80D:
          args.deductions80D !== undefined ? Number(args.deductions80D) : undefined,
        nps80CCD:
          args.nps80CCD !== undefined ? Number(args.nps80CCD) : undefined,
        otherDeductions:
          args.otherDeductions !== undefined
            ? Number(args.otherDeductions)
            : undefined,
        currency,
      });
    case "calculate_retirement_fire":
      return calculateRetirementFire({
        currentAge: Number(args.currentAge ?? 30),
        retirementAge: Number(args.retirementAge ?? 50),
        monthlyExpense: Number(
          args.monthlyExpense ?? (currency === "INR" ? 60000 : 4000)
        ),
        currentSavings: Number(
          args.currentSavings ?? (currency === "INR" ? 1000000 : 50000)
        ),
        monthlySavings: Number(
          args.monthlySavings ?? (currency === "INR" ? 40000 : 1500)
        ),
        expectedReturn:
          args.expectedReturn !== undefined ? Number(args.expectedReturn) : 11,
        inflationRate:
          args.inflationRate !== undefined ? Number(args.inflationRate) : undefined,
        currency,
      });
    default:
      return null;
  }
}

function encodeSse(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function streamOpenAi(
  controller: ReadableStreamDefaultController<Uint8Array>,
  apiKey: string,
  model: ModelId,
  messages: IncomingMessage[],
  defaultCurrency: CurrencyCode
) {
  const openaiModel =
    model.startsWith("gemini-") ? "gpt-4o-mini" : model;

  const fullMessages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  // Step 1: Ask OpenAI with tool definitions (non-streamed tool negotiation so tool widgets emit before text)
  const firstRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: openaiModel,
      messages: fullMessages,
      tools: OPENAI_TOOLS,
      tool_choice: "auto",
    }),
  });

  if (!firstRes.ok) {
    const errText = await firstRes.text();
    throw new Error(`OpenAI API error (${firstRes.status}): ${errText.slice(0, 220)}`);
  }

  const firstData = (await firstRes.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{
          id: string;
          function: { name: string; arguments: string };
        }>;
      };
    }>;
  };

  const assistantMsg = firstData.choices?.[0]?.message;
  const toolCalls = assistantMsg?.tool_calls;

  if (!toolCalls || toolCalls.length === 0) {
    const text = assistantMsg?.content ?? "";
    const chunks = text.match(/(\S+\s*)/g) ?? [text];
    for (const chunk of chunks) {
      controller.enqueue(encodeSse({ type: "text", delta: chunk }));
      await sleep(12);
    }
    return;
  }

  // Execute tool calls and emit interactive widgets
  const toolResultMessages: Array<{
    role: "tool";
    tool_call_id: string;
    content: string;
  }> = [];

  for (const tc of toolCalls) {
    let parsedArgs: Record<string, unknown> = {};
    try {
      parsedArgs = JSON.parse(tc.function.arguments || "{}");
    } catch {
      parsedArgs = {};
    }
    const result = executeNamedFinanceTool(
      tc.function.name,
      parsedArgs,
      defaultCurrency
    );
    if (result) {
      controller.enqueue(encodeSse({ type: "tool", tool: result }));
      toolResultMessages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(result),
      });
    } else {
      toolResultMessages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify({ error: "Unknown tool" }),
      });
    }
  }

  // Step 2: Stream final narrative explanation from OpenAI
  const secondRes = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: openaiModel,
      stream: true,
      messages: [...fullMessages, assistantMsg, ...toolResultMessages],
    }),
  });

  if (!secondRes.ok || !secondRes.body) {
    const errText = await secondRes.text();
    throw new Error(`OpenAI stream error (${secondRes.status}): ${errText.slice(0, 220)}`);
  }

  const reader = secondRes.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const dataStr = trimmed.slice(5).trim();
      if (dataStr === "[DONE]") return;
      try {
        const parsed = JSON.parse(dataStr) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          controller.enqueue(encodeSse({ type: "text", delta }));
        }
      } catch {
        // Ignore partial JSON lines
      }
    }
  }
}

async function streamGemini(
  controller: ReadableStreamDefaultController<Uint8Array>,
  apiKey: string,
  messages: IncomingMessage[],
  defaultCurrency: CurrencyCode
) {
  const geminiModel = "gemini-3.5-flash-lite";
  const lastUserMsg =
    [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  // Check for finance tool intent via deterministic parser or Gemini function calling
  const { detectAndRunFinanceTool } = await import("@/lib/finance");
  const detectedTool = detectAndRunFinanceTool(lastUserMsg, defaultCurrency);
  if (detectedTool) {
    controller.enqueue(encodeSse({ type: "tool", tool: detectedTool }));
  }

  const systemInstruction = detectedTool
    ? `${SYSTEM_PROMPT}\n\nNote: An interactive finance widget with these exact calculated numbers was already attached to the message:\n${JSON.stringify(
        detectedTool
      )}\nExplain these exact results clearly without contradicting the numbers.`
    : SYSTEM_PROMPT;

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents,
    }),
  });

  if (!res.ok || !res.body) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 220)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const dataStr = trimmed.slice(5).trim();
      if (!dataStr) continue;
      try {
        const parsed = JSON.parse(dataStr) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const textPart = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textPart) {
          controller.enqueue(encodeSse({ type: "text", delta: textPart }));
        }
      } catch {
        // Ignore partial frames
      }
    }
  }
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
      status: 400,
    });
  }

  const messages = body.messages ?? [];
  const model: ModelId = body.model ?? "gpt-4o";
  const settings = body.settings ?? {};
  const defaultCurrency: CurrencyCode = settings.defaultCurrency ?? "USD";

  const openaiKey = settings.openaiKey?.trim() || process.env.OPENAI_API_KEY || "";
  const geminiKey = settings.geminiKey?.trim() || process.env.GEMINI_API_KEY || "";
  const providerPref = settings.provider ?? "auto";

  let activeMode: "openai" | "gemini" | "simulated" = "simulated";
  if (providerPref === "openai" && openaiKey) {
    activeMode = "openai";
  } else if (providerPref === "gemini" && geminiKey) {
    activeMode = "gemini";
  } else if (providerPref === "auto") {
    if (model.startsWith("gemini-") && geminiKey) {
      activeMode = "gemini";
    } else if (openaiKey) {
      activeMode = "openai";
    } else if (geminiKey) {
      activeMode = "gemini";
    }
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(encodeSse({ type: "meta", mode: activeMode }));

        if (activeMode === "openai") {
          await streamOpenAi(
            controller,
            openaiKey,
            model,
            messages,
            defaultCurrency
          );
        } else if (activeMode === "gemini") {
          await streamGemini(controller, geminiKey, messages, defaultCurrency);
        } else {
          const lastUser =
            [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

          // Support explicit slash finance tool commands too
          let sim: { text: string; tools: FinanceToolResult[] };
          if (lastUser.startsWith("/sip")) {
            const tool = calculateCompoundSip({
              initialAmount: defaultCurrency === "INR" ? 100000 : 5000,
              monthlyContribution: defaultCurrency === "INR" ? 15000 : 500,
              annualReturnRate: 12,
              years: 10,
              inflationRate: defaultCurrency === "INR" ? 6 : 3,
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (lastUser.startsWith("/emi")) {
            const tool = calculateLoanEmi({
              principal: defaultCurrency === "INR" ? 3000000 : 250000,
              annualInterestRate: 8.5,
              tenureYears: 20,
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (lastUser.startsWith("/budget")) {
            const tool = calculateBudgetPlanner({
              monthlyIncome: defaultCurrency === "INR" ? 100000 : 6000,
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (lastUser.startsWith("/cagr")) {
            const tool = calculateCagrGoal({
              initialValue: defaultCurrency === "INR" ? 100000 : 10000,
              targetValue: defaultCurrency === "INR" ? 500000 : 50000,
              years: 10,
              expectedAnnualReturn: 12,
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (
            lastUser.startsWith("/scheme") ||
            lastUser.startsWith("/ppf") ||
            lastUser.startsWith("/ssy") ||
            lastUser.startsWith("/nps")
          ) {
            const scheme = lastUser.startsWith("/ssy")
              ? "ssy"
              : lastUser.startsWith("/nps")
              ? "nps"
              : "ppf";
            const tool = calculateGovtScheme({
              scheme,
              contributionAmount:
                scheme === "nps" ? 10000 : 150000,
              currency: "INR",
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (lastUser.startsWith("/fd") || lastUser.startsWith("/rd")) {
            const mode = lastUser.startsWith("/rd") ? "rd" : "fd";
            const tool = calculateFdRd({
              mode,
              amount:
                mode === "fd"
                  ? defaultCurrency === "INR"
                    ? 500000
                    : 25000
                  : defaultCurrency === "INR"
                  ? 10000
                  : 500,
              annualRate: defaultCurrency === "INR" ? 7.25 : 4.75,
              tenureMonths: 36,
              compounding: "quarterly",
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (lastUser.startsWith("/tax")) {
            const tool = calculateTaxEstimator({
              annualIncome: defaultCurrency === "INR" ? 1500000 : 95000,
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else if (lastUser.startsWith("/fire")) {
            const tool = calculateRetirementFire({
              currentAge: 30,
              retirementAge: 50,
              monthlyExpense: defaultCurrency === "INR" ? 60000 : 4000,
              currentSavings: defaultCurrency === "INR" ? 1000000 : 50000,
              monthlySavings: defaultCurrency === "INR" ? 40000 : 1500,
              expectedReturn: 11,
              currency: defaultCurrency,
            });
            sim = { text: formatFinanceSummaryMarkdown(tool), tools: [tool] };
          } else {
            sim = generateSimulatedResponse(lastUser, model, defaultCurrency);
          }

          for (const tool of sim.tools) {
            controller.enqueue(encodeSse({ type: "tool", tool }));
          }

          const tokens = sim.text.match(/(\S+\s*|\n)/g) ?? [sim.text];
          for (const token of tokens) {
            controller.enqueue(encodeSse({ type: "text", delta: token }));
            await sleep(16);
          }
        }

        controller.enqueue(encodeSse({ type: "done" }));
        controller.close();
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to generate response.";
        controller.enqueue(encodeSse({ type: "error", message }));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
