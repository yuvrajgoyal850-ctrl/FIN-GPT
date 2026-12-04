"use client";

import dynamic from "next/dynamic";

const ChatWorkspace = dynamic(
  () => import("@/components/ChatWorkspace").then((mod) => mod.ChatWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen w-full items-center justify-center bg-[#212121] text-sm text-neutral-400">
        Loading ChatGPT Finance Studio...
      </div>
    ),
  }
);

export function ClientChatShell() {
  return <ChatWorkspace />;
}
