import type { ApiSettings, Conversation, ModelOption } from "@/types/chat";

export const MODELS: ModelOption[] = [
  {
    id: "gpt-4o",
    name: "GPT-4o",
    description: "Flagship model for reasoning, coding & finance tools",
    badge: "Default",
  },
  {
    id: "gpt-4o-mini",
    name: "GPT-4o mini",
    description: "Fast and lightweight everyday assistant",
  },
  {
    id: "o3-mini",
    name: "o3-mini",
    description: "Deep analytical & quantitative reasoning",
  },
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash-Lite",
    description: "High-speed Google Gemini model",
  },
];

const CONVERSATIONS_KEY = "chatgpt_clone_conversations_v1";
const SETTINGS_KEY = "chatgpt_clone_settings_v1";
const THEME_KEY = "chatgpt_clone_theme_v1";

export const DEFAULT_SETTINGS: ApiSettings = {
  provider: "auto",
  openaiKey: "",
  geminiKey: "",
  defaultCurrency: "USD",
};

export function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Conversation[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((conv) =>
      (conv.model as string) === "gemini-2.5-flash"
        ? { ...conv, model: "gemini-3.5-flash-lite" }
        : conv
    );
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings(): ApiSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<ApiSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ApiSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadTheme(): "dark" | "light" {
  if (typeof window === "undefined") return "dark";
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    return val === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function saveTheme(theme: "dark" | "light"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
