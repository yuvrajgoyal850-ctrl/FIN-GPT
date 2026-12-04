"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck, X } from "lucide-react";
import type { ApiSettings, CurrencyCode } from "@/types/chat";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ApiSettings;
  onSave: (updated: ApiSettings) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onSave,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<ApiSettings>(settings);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-main)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-semibold">API & Finance Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              AI Provider Mode
            </label>
            <select
              value={draft.provider}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  provider: e.target.value as ApiSettings["provider"],
                })
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="auto">
                Auto (Use API key if set, otherwise Simulated Streaming)
              </option>
              <option value="openai">OpenAI API</option>
              <option value="gemini">Google Gemini API</option>
              <option value="simulated">
                Simulated Streaming + Deterministic Finance Tools
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              OpenAI API Key (Optional)
            </label>
            <input
              type="password"
              value={draft.openaiKey}
              onChange={(e) => setDraft({ ...draft, openaiKey: e.target.value })}
              placeholder="sk-... (or set OPENAI_API_KEY in .env.local)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Google Gemini API Key (Optional)
            </label>
            <input
              type="password"
              value={draft.geminiKey}
              onChange={(e) => setDraft({ ...draft, geminiKey: e.target.value })}
              placeholder="AIza... (or set GEMINI_API_KEY in .env.local)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Default Finance Currency
            </label>
            <select
              value={draft.defaultCurrency}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  defaultCurrency: e.target.value as CurrencyCode,
                })
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-composer)] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="USD">USD ($) — US Dollar</option>
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
            </select>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Keys entered here are stored only in your browser&apos;s{" "}
              <code>localStorage</code> and sent only to your local Next.js{" "}
              <code>/api/chat</code> route when generating replies.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--bg-hover)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
