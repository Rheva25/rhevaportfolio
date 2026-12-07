"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Terminal } from "lucide-react";

const COMMANDS: { cmd: string; label: string; href: string; external?: boolean }[] = [
  { cmd: "new devlog", label: "+ devlog", href: "/admin/devlogs/new" },
  { cmd: "new project", label: "+ project", href: "/admin/projects/new" },
  { cmd: "new article", label: "+ article", href: "/admin/articles/new" },
  { cmd: "inquiries", label: "inquiries", href: "/admin/inquiries" },
  { cmd: "settings", label: "settings", href: "/admin/settings" },
  { cmd: "studio", label: "studio ↗", href: "https://studio.iqbalabs.id", external: true },
];

export function QuickCommandWindow({
  unreadInquiries,
  totalDevlogs,
  totalProjects,
}: {
  unreadInquiries: number;
  totalDevlogs: number;
  totalProjects: number;
}) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const runCommand = (raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return;

    const match = COMMANDS.find(
      (c) => c.cmd === q || c.cmd.includes(q) || q.includes(c.cmd)
    );

    if (match) {
      setFeedback(`executing: ${match.cmd}...`);
      if (match.external) {
        window.open(match.href, "_blank", "noopener,noreferrer");
      } else {
        router.push(match.href);
      }
      setInput("");
      return;
    }

    if (q === "help") {
      setFeedback("try: new devlog | new project | new article | inquiries | settings | studio");
      setInput("");
      return;
    }

    setFeedback(`unknown command "${q}". type "help"`);
  };

  return (
    <div className="bg-[#09090B] text-white retromac-window-blue flex flex-col justify-between">
      {/* Mini Terminal Titlebar */}
      <div className="border-b-2 border-zinc-800 px-3 py-2 flex items-center justify-between font-mono text-[11px]">
        <span className="flex items-center gap-2 font-bold tracking-wider">
          <Terminal className="h-3.5 w-3.5 text-[#007BFF]" />
          QUICK_CMD.SH
        </span>
        <span className="text-[#38BDF8] font-bold">● READY</span>
      </div>

      {/* Telemetry & Output */}
      <div className="p-4 font-mono text-xs space-y-2">
        <div className="text-zinc-400">&gt; db: firestore connected</div>
        <div className="text-zinc-400">
          &gt; index: {totalProjects} projects · {totalDevlogs} devlogs
        </div>
        <div className={unreadInquiries > 0 ? "text-[#38BDF8] font-bold" : "text-emerald-400"}>
          &gt; inbox: {unreadInquiries} unread {unreadInquiries === 1 ? "inquiry" : "inquiries"}
        </div>
        {feedback && <div className="text-amber-300">&gt; {feedback}</div>}

        {/* Quick Clickable Command Chips */}
        <div className="pt-2 flex flex-wrap gap-1.5">
          {COMMANDS.map((c) => (
            <button
              key={c.cmd}
              type="button"
              onClick={() => runCommand(c.cmd)}
              className="px-2 py-1 text-[10px] border border-zinc-700 hover:border-[#007BFF] hover:bg-[#007BFF] hover:text-white transition-colors cursor-pointer"
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Interactive Prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(input);
          }}
          className="pt-3 mt-2 border-t border-zinc-800 flex items-center gap-2"
        >
          <span className="text-[#007BFF] font-bold">$</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="type 'new devlog' or 'help'..."
            aria-label="Quick command input"
            className="bg-transparent outline-none text-white placeholder:text-zinc-600 w-full text-xs"
          />
        </form>
      </div>
    </div>
  );
}
