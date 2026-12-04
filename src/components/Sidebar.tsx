"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  Flame,
  Landmark,
  MessageSquare,
  Moon,
  PanelLeftClose,
  Pencil,
  Percent,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  Settings,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import type { Conversation, FinanceToolType } from "@/types/chat";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onOpenFinanceStudio: (tool?: FinanceToolType) => void;
  onOpenSettings: () => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

const SIDEBAR_FINANCE_TOOLS: Array<{
  id: FinanceToolType;
  label: string;
  tag?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: "govt_scheme",
    label: "Govt Schemes",
    tag: "PPF·NPS·SSY",
    icon: Building2,
    accent: "text-teal-500",
  },
  {
    id: "fd_rd",
    label: "FD & RD",
    icon: Percent,
    accent: "text-indigo-500",
  },
  {
    id: "tax_estimator",
    label: "Income Tax",
    icon: Receipt,
    accent: "text-rose-500",
  },
  {
    id: "retirement_fire",
    label: "FIRE & Retire",
    icon: Flame,
    accent: "text-orange-500",
  },
  {
    id: "compound_sip",
    label: "SIP & Compound",
    icon: TrendingUp,
    accent: "text-emerald-500",
  },
  {
    id: "loan_emi",
    label: "Loan EMI",
    icon: Landmark,
    accent: "text-amber-500",
  },
  {
    id: "budget_planner",
    label: "50/30/20 Budget",
    icon: PiggyBank,
    accent: "text-sky-500",
  },
  {
    id: "cagr_goal",
    label: "CAGR & Goal",
    icon: Target,
    accent: "text-violet-500",
  },
];

function getDateBucket(timestamp: number): string {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const sevenDaysAgo = startOfToday - 7 * 86_400_000;

  if (timestamp >= startOfToday) return "Today";
  if (timestamp >= startOfYesterday) return "Yesterday";
  if (timestamp >= sevenDaysAgo) return "Previous 7 Days";
  return "Older";
}

export function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onOpenFinanceStudio,
  onOpenSettings,
  theme,
  onToggleTheme,
}: SidebarProps) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [toolsExpanded, setToolsExpanded] = useState(true);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = conversations
      .filter((c) => {
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.messages.some((m) => m.content.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);

    const buckets: Record<string, Conversation[]> = {
      Today: [],
      Yesterday: [],
      "Previous 7 Days": [],
      Older: [],
    };

    for (const conv of filtered) {
      buckets[getDateBucket(conv.updatedAt)].push(conv);
    }
    return buckets;
  }, [conversations, search]);

  const startRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editTitle.trim();
    if (trimmed) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[268px] shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-all duration-200 md:static ${
          isOpen
            ? "translate-x-0"
            : "-translate-x-full md:hidden"
        }`}
      >
        {/* Top action row */}
        <div className="flex items-center justify-between px-3 pt-3 pb-2">
          <button
            type="button"
            onClick={onClose}
            title="Close sidebar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <PanelLeftClose className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onNewChat}
            title="New chat"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>New chat</span>
          </button>
        </div>

        {/* Finance Studio & quick tool launcher */}
        <div className="px-3 pb-2">
          <div className="flex items-center gap-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-1">
            <button
              type="button"
              onClick={() => onOpenFinanceStudio()}
              className="flex flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-medium text-emerald-600 transition hover:bg-emerald-500/10 dark:text-emerald-400"
            >
              <Calculator className="h-4 w-4 shrink-0" />
              <span className="flex-1 truncate">Finance Tools</span>
              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase">
                {SIDEBAR_FINANCE_TOOLS.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setToolsExpanded((v) => !v)}
              title={toolsExpanded ? "Collapse finance tools" : "Expand finance tools"}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-600 transition hover:bg-emerald-500/15 dark:text-emerald-400"
            >
              {toolsExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          {toolsExpanded && (
            <div className="mt-1.5 grid grid-cols-2 gap-1">
              {SIDEBAR_FINANCE_TOOLS.map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onOpenFinanceStudio(tool.id)}
                    title={tool.tag ? `${tool.label} (${tool.tag})` : tool.label}
                    className={`flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-main)]/60 px-2 py-1.5 text-left text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-emerald-500/40 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] ${
                      tool.id === "govt_scheme"
                        ? "col-span-2 border-teal-500/25 bg-teal-500/5"
                        : ""
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${tool.accent}`} />
                    <span className="truncate">{tool.label}</span>
                    {tool.tag && (
                      <span className="ml-auto rounded bg-teal-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-teal-600 dark:text-teal-400">
                        {tool.tag}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Search input */}
        <div className="px-3 pb-2">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-transparent py-1.5 pr-7 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500/60 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation history list */}
        <div className="flex-1 overflow-y-auto px-2 py-1">
          {conversations.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-[var(--text-muted)]">
              No saved chats yet. Start a conversation or try a Finance Tool.
            </div>
          ) : (
            Object.entries(grouped).map(([bucket, items]) => {
              if (items.length === 0) return null;
              return (
                <div key={bucket} className="mb-3">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                    {bucket}
                  </div>
                  <div className="space-y-0.5">
                    {items.map((conv) => {
                      const isActive = conv.id === activeId;
                      const isEditing = editingId === conv.id;
                      return (
                        <div
                          key={conv.id}
                          onClick={() => {
                            if (!isEditing) onSelectConversation(conv.id);
                          }}
                          className={`group relative flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition ${
                            isActive
                              ? "bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />

                          {isEditing ? (
                            <div
                              className="flex flex-1 items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                autoFocus
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") commitRename(conv.id);
                                  if (e.key === "Escape") setEditingId(null);
                                }}
                                className="w-full rounded border border-emerald-500/60 bg-[var(--bg-main)] px-1.5 py-0.5 text-xs focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitRename(conv.id)}
                                className="text-emerald-500 hover:text-emerald-400"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="flex-1 truncate text-[13px]">
                                {conv.title}
                              </span>
                              <div className="hidden items-center gap-0.5 group-hover:flex">
                                <button
                                  type="button"
                                  title="Rename"
                                  onClick={(e) => startRename(conv, e)}
                                  className="rounded p-1 text-[var(--text-muted)] hover:bg-black/10 hover:text-[var(--text-primary)] dark:hover:bg-white/10"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteConversation(conv.id);
                                  }}
                                  className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/15 hover:text-red-500"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Bottom footer controls */}
        <div className="border-t border-[var(--border-subtle)] p-2 space-y-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
            <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-4 w-4" />
            <span>API & Finance Settings</span>
          </button>
        </div>
      </aside>
    </>
  );
}
