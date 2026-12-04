"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Bot,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Landmark,
  PanelLeftOpen,
  PiggyBank,
  Receipt,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Square,
  TrendingUp,
} from "lucide-react";
import { FinanceDrawer } from "@/components/finance/FinanceDrawer";
import { FinanceWidget } from "@/components/finance/FinanceWidget";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { SettingsModal } from "@/components/SettingsModal";
import { Sidebar } from "@/components/Sidebar";
import {
  loadConversations,
  loadSettings,
  loadTheme,
  MODELS,
  saveConversations,
  saveSettings,
  saveTheme,
} from "@/lib/storage";
import type {
  ApiSettings,
  ChatMessage,
  Conversation,
  FinanceToolResult,
  FinanceToolType,
  ModelId,
} from "@/types/chat";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildMessagePair(
  prompt: string,
  attachedFinanceTool?: FinanceToolResult
): { userMsg: ChatMessage; assistantMsg: ChatMessage; now: number } {
  const now = Date.now();
  return {
    now,
    userMsg: {
      id: createId(),
      role: "user",
      content: prompt,
      createdAt: now,
    },
    assistantMsg: {
      id: createId(),
      role: "assistant",
      content: "",
      createdAt: now + 1,
      financeTools: attachedFinanceTool ? [attachedFinanceTool] : [],
    },
  };
}

function buildBlankAssistant(): { assistantMsg: ChatMessage; now: number } {
  const now = Date.now();
  return {
    now,
    assistantMsg: {
      id: createId(),
      role: "assistant",
      content: "",
      createdAt: now,
      financeTools: [],
    },
  };
}

const STARTER_PROMPTS = [
  {
    title: "Govt Schemes (PPF / SSY / NPS)",
    subtitle: "Simulate ₹1.5L/yr in PPF at 7.1% for 15 yrs",
    prompt: "Calculate PPF of ₹1.5 lakh per year at 7.1% for 15 years",
    icon: Building2,
    accent: "text-teal-500",
  },
  {
    title: "Income Tax Regime Compare",
    subtitle: "New vs Old Regime on ₹15L salary",
    prompt: "Compare New vs Old income tax on ₹15 lakh annual salary",
    icon: Receipt,
    accent: "text-rose-500",
  },
  {
    title: "Compound SIP Projection",
    subtitle: "Simulate $500/mo over 15 years at 12%",
    prompt: "Calculate SIP of $500/month with $5,000 initial for 15 years at 12% annual return",
    icon: TrendingUp,
    accent: "text-emerald-500",
  },
  {
    title: "Loan / Mortgage EMI",
    subtitle: "$300,000 mortgage at 6.5% for 30 years",
    prompt: "Calculate EMI for a $300,000 mortgage loan at 6.5% for 30 years",
    icon: Landmark,
    accent: "text-amber-500",
  },
  {
    title: "50/30/20 Monthly Budget",
    subtitle: "Cashflow split for $6,500 monthly income",
    prompt: "Create a 50/30/20 budget plan for a $6,500 monthly income",
    icon: PiggyBank,
    accent: "text-sky-500",
  },
  {
    title: "Async TypeScript Pattern",
    subtitle: "Clean fetch wrapper with AbortController",
    prompt: "Show me a clean TypeScript async/await fetch helper with timeout and error handling",
    icon: Code2,
    accent: "text-violet-500",
  },
];

export function ChatWorkspace() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const loaded = loadConversations();
    if (loaded.length === 0) return null;
    return [...loaded].sort((a, b) => b.updatedAt - a.updatedAt)[0].id;
  });
  const [selectedModel, setSelectedModel] = useState<ModelId>(() => {
    const loaded = loadConversations();
    if (loaded.length === 0) return "gpt-4o";
    return [...loaded].sort((a, b) => b.updatedAt - a.updatedAt)[0].model;
  });
  const [modelMenuOpen, setModelMenuOpen] = useState(false);

  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeModeBadge, setActiveModeBadge] = useState<
    "openai" | "gemini" | "simulated" | null
  >(null);

  const [theme, setTheme] = useState<"dark" | "light">(() => loadTheme());
  const [settings, setSettings] = useState<ApiSettings>(() => loadSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [financeDrawerOpen, setFinanceDrawerOpen] = useState(false);
  const [activeFinanceTool, setActiveFinanceTool] =
    useState<FinanceToolType>("govt_scheme");
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const openFinanceStudio = (tool?: FinanceToolType) => {
    if (tool) setActiveFinanceTool(tool);
    setFinanceDrawerOpen(true);
  };

  const abortRef = useRef<AbortController | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    saveTheme(theme);
  }, [theme]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, isStreaming]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "auto";
    textareaRef.current.style.height = `${Math.min(
      textareaRef.current.scrollHeight,
      180
    )}px`;
  }, [input]);

  const hasLiveKey = Boolean(
    settings.openaiKey.trim() || settings.geminiKey.trim()
  );

  const handleNewChat = () => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    setActiveId(null);
    setInput("");
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handleRenameConversation = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt: Date.now() } : c))
    );
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // Ignore
    }
  };

  const sendMessage = async (
    overrideText?: string,
    attachedFinanceTool?: FinanceToolResult
  ) => {
    const prompt = (overrideText ?? input).trim();
    if (!prompt || isStreaming) return;

    if (!overrideText) setInput("");

    const { now, userMsg, assistantMsg } = buildMessagePair(
      prompt,
      attachedFinanceTool
    );
    const assistantMsgId = assistantMsg.id;

    let targetConvId = activeId;
    let historyForApi: Array<{ role: ChatMessage["role"]; content: string }> = [];

    if (!targetConvId) {
      targetConvId = createId();
      const title = prompt.length > 42 ? `${prompt.slice(0, 42)}...` : prompt;
      const newConv: Conversation = {
        id: targetConvId,
        title,
        model: selectedModel,
        messages: [userMsg, assistantMsg],
        createdAt: now,
        updatedAt: now,
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(targetConvId);
      historyForApi = [{ role: "user", content: prompt }];
    } else {
      const existing = conversations.find((c) => c.id === targetConvId);
      const prevMsgs = existing?.messages ?? [];
      historyForApi = [
        ...prevMsgs.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: prompt },
      ];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                model: selectedModel,
                updatedAt: now,
                messages: [...c.messages, userMsg, assistantMsg],
              }
            : c
        )
      );
    }

    await streamResponse(targetConvId, assistantMsgId, historyForApi);
  };

  const streamResponse = async (
    conversationId: string,
    assistantMsgId: string,
    historyForApi: Array<{ role: ChatMessage["role"]; content: string }>
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          model: selectedModel,
          settings,
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Request failed with status ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          try {
            const payload = JSON.parse(jsonStr) as
              | { type: "meta"; mode: "openai" | "gemini" | "simulated" }
              | { type: "tool"; tool: FinanceToolResult }
              | { type: "text"; delta: string }
              | { type: "error"; message: string }
              | { type: "done" };

            if (payload.type === "meta") {
              setActiveModeBadge(payload.mode);
            } else if (payload.type === "tool") {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === conversationId
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId
                            ? {
                                ...m,
                                financeTools: [
                                  ...(m.financeTools ?? []),
                                  payload.tool,
                                ],
                              }
                            : m
                        ),
                      }
                    : c
                )
              );
            } else if (payload.type === "text") {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === conversationId
                    ? {
                        ...c,
                        updatedAt: Date.now(),
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId
                            ? { ...m, content: m.content + payload.delta }
                            : m
                        ),
                      }
                    : c
                )
              );
            } else if (payload.type === "error") {
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === conversationId
                    ? {
                        ...c,
                        messages: c.messages.map((m) =>
                          m.id === assistantMsgId
                            ? {
                                ...m,
                                isError: true,
                                content:
                                  m.content ||
                                  `Error: ${payload.message}`,
                              }
                            : m
                        ),
                      }
                    : c
                )
              );
            }
          } catch {
            // Ignore malformed SSE line
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const message =
          err instanceof Error ? err.message : "Unexpected network error";
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId
                      ? {
                          ...m,
                          isError: true,
                          content: `Error: ${message}`,
                        }
                      : m
                  ),
                }
              : c
          )
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleRegenerate = async (assistantMsgId: string) => {
    if (!activeConversation || isStreaming) return;
    const idx = activeConversation.messages.findIndex(
      (m) => m.id === assistantMsgId
    );
    if (idx <= 0) return;

    const historyBefore = activeConversation.messages.slice(0, idx);
    const { now, assistantMsg: blankAssistant } = buildBlankAssistant();
    const newAssistantId = blankAssistant.id;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: now,
              messages: [...historyBefore, blankAssistant],
            }
          : c
      )
    );

    await streamResponse(
      activeConversation.id,
      newAssistantId,
      historyBefore.map((m) => ({ role: m.role, content: m.content }))
    );
  };

  const currentModelObj =
    MODELS.find((m) => m.id === selectedModel) ?? MODELS[0];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeId={activeId}
        onSelectConversation={(id) => {
          setActiveId(id);
          const conv = conversations.find((c) => c.id === id);
          if (conv) setSelectedModel(conv.model);
        }}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        onOpenFinanceStudio={openFinanceStudio}
        onOpenSettings={() => setSettingsOpen(true)}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "dark" ? "light" : "dark"))
        }
      />

      {/* Main Chat Column */}
      <main className="relative flex flex-1 flex-col overflow-hidden">
        {/* Top Navigation Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-3 sm:px-4">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <PanelLeftOpen className="h-5 w-5" />
              </button>
            )}

            {/* Model Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-base font-semibold transition hover:bg-[var(--bg-hover)]"
              >
                <span>{currentModelObj.name}</span>
                <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
              </button>

              {modelMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setModelMenuOpen(false)}
                  />
                  <div className="absolute left-0 z-40 mt-1.5 w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] p-1.5 shadow-xl">
                    {MODELS.map((m) => {
                      const active = m.id === selectedModel;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedModel(m.id);
                            setModelMenuOpen(false);
                          }}
                          className={`flex w-full items-start justify-between rounded-xl px-3 py-2.5 text-left transition ${
                            active
                              ? "bg-[var(--bg-hover)]"
                              : "hover:bg-[var(--bg-hover)]/60"
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2 text-sm font-medium">
                              <span>{m.name}</span>
                              {m.badge && (
                                <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                                  {m.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                              {m.description}
                            </p>
                          </div>
                          {active && (
                            <Check className="mt-0.5 h-4 w-4 text-emerald-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] sm:flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  activeModeBadge === "openai" ||
                  activeModeBadge === "gemini" ||
                  hasLiveKey
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
              />
              <span>
                {activeModeBadge === "openai"
                  ? "OpenAI Live"
                  : activeModeBadge === "gemini"
                  ? "Gemini Live"
                  : hasLiveKey
                  ? "API Ready"
                  : "Smart Demo Mode"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFinanceDrawerOpen(true)}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-400"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Finance Tools</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] sm:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Conversation Feed or Empty State */}
        <div className="flex-1 overflow-y-auto">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-4 py-10">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                <Sparkles className="h-6 w-6" />
              </div>
              <h1 className="mb-2 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
                What can I help with?
              </h1>
              <p className="mb-8 max-w-md text-center text-sm text-[var(--text-secondary)]">
                Ask anything, generate syntax-highlighted code, or run live
                interactive Finance Tools directly inside chat.
              </p>

              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                {STARTER_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => sendMessage(item.prompt)}
                      className="group flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 text-left transition hover:border-emerald-500/40 hover:bg-[var(--bg-hover)]"
                    >
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${item.accent}`} />
                      <div>
                        <div className="text-sm font-semibold">{item.title}</div>
                        <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                <span>Quick slash commands:</span>
                {["/scheme", "/sip", "/emi", "/fd", "/tax", "/fire", "/budget", "/cagr"].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => sendMessage(cmd)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] transition hover:border-emerald-500/50"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6">
              {activeConversation.messages.map((msg, index) => {
                const isUser = msg.role === "user";
                const isLast = index === activeConversation.messages.length - 1;

                if (isUser) {
                  return (
                    <div key={msg.id} className="group flex justify-end">
                      <div className="relative max-w-[82%] rounded-3xl bg-[var(--bg-user-bubble)] px-5 py-3 text-[15px] leading-relaxed text-[var(--text-primary)]">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.content)}
                          title="Copy message"
                          className="absolute -bottom-6 right-2 hidden items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] group-hover:flex"
                        >
                          {copiedMsgId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="group flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] text-emerald-500">
                      <Bot className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      {/* Embedded Interactive Finance Widgets */}
                      {msg.financeTools && msg.financeTools.length > 0 && (
                        <div className="mb-3 space-y-3">
                          {msg.financeTools.map((toolRes, tIdx) => (
                            <FinanceWidget
                              key={`${msg.id}-tool-${tIdx}`}
                              initialResult={toolRes}
                              onAskAi={(followUp, updatedTool) =>
                                sendMessage(followUp, updatedTool)
                              }
                            />
                          ))}
                        </div>
                      )}

                      {msg.content ? (
                        <div
                          className={
                            msg.isError ? "text-rose-500" : "text-[var(--text-primary)]"
                          }
                        >
                          <MarkdownRenderer content={msg.content} />
                        </div>
                      ) : (
                        isStreaming &&
                        isLast && (
                          <div className="flex items-center gap-1.5 py-2 text-sm text-[var(--text-muted)]">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                            <span>Thinking...</span>
                          </div>
                        )
                      )}

                      {/* Message Footer Actions */}
                      {msg.content && !(isStreaming && isLast) && (
                        <div className="mt-2 flex items-center gap-2 opacity-80 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          >
                            {copiedMsgId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-500" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRegenerate(msg.id)}
                            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Regenerate</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={scrollAnchorRef} />
            </div>
          )}
        </div>

        {/* Bottom Composer */}
        <div className="shrink-0 px-4 pt-2 pb-4">
          <div className="mx-auto max-w-3xl">
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-4 pt-3 pb-2.5 shadow-sm focus-within:border-emerald-500/50">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage();
                  }
                }}
                placeholder="Message ChatGPT or try /scheme, /sip, /emi, /fd, /tax, /fire..."
                className="max-h-44 w-full resize-none bg-transparent text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />

              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openFinanceStudio()}
                    className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-main)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-emerald-500/50 hover:text-emerald-500"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    <span>Finance Studio</span>
                  </button>

                  {["/scheme", "/sip", "/emi", "/tax"].map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => sendMessage(cmd)}
                      disabled={isStreaming}
                      className="hidden rounded-full px-2 py-1 font-mono text-[11px] text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] sm:inline-block"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    title="Stop generating"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-main)] transition hover:opacity-85"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void sendMessage()}
                    disabled={!input.trim()}
                    title="Send message"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--bg-main)] transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <p className="mt-2 text-center text-[11px] text-[var(--text-muted)]">
              ChatGPT Finance Studio can make mistakes. Verify important financial
              decisions independently.
            </p>
          </div>
        </div>
      </main>

      <SettingsModal
        key={settingsOpen ? "open" : "closed"}
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={(updated) => {
          setSettings(updated);
          saveSettings(updated);
        }}
      />

      <FinanceDrawer
        key={`drawer-${settings.defaultCurrency}`}
        isOpen={financeDrawerOpen}
        activeTool={activeFinanceTool}
        onSelectTool={setActiveFinanceTool}
        onClose={() => setFinanceDrawerOpen(false)}
        defaultCurrency={settings.defaultCurrency}
        onSendToChat={(prompt, result) => {
          void sendMessage(prompt, result);
        }}
      />
    </div>
  );
}
