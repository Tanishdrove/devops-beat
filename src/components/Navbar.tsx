"use client";

import React from "react";
import {
  ShieldCheck,
  Lock,
  GitBranch,
  Container,
  Boxes,
  Terminal,
  CalendarClock,
  Network,
  GitCompare,
  KeyRound,
  FileText,
  ShieldAlert,
  Gauge,
  ServerCog,
  Regex,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

export type ToolId =
  | "home"
  | "secrets"
  | "cicd"
  | "dockerfile"
  | "kubernetes"
  | "cron"
  | "cidr"
  | "terraform"
  | "certjwt"
  | "postmortem"
  | "iamrbac"
  | "slo"
  | "configgen"
  | "regexlog"
  | "infradiagram";

interface NavbarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
}

const ROW_1_TOOLS: {
  id: ToolId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "secrets", label: "Secrets", icon: Lock },
  { id: "cicd", label: "CI/CD", icon: GitBranch },
  { id: "dockerfile", label: "Docker", icon: Container },
  { id: "kubernetes", label: "K8s", icon: Boxes },
  { id: "cron", label: "Cron", icon: CalendarClock },
  { id: "cidr", label: "VPC", icon: Network },
  { id: "terraform", label: "TF Plan", icon: GitCompare },
];

const ROW_2_TOOLS: {
  id: ToolId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "certjwt", label: "Cert/JWT", icon: KeyRound },
  { id: "postmortem", label: "SRE Docs", icon: FileText },
  { id: "iamrbac", label: "IAM/RBAC", icon: ShieldAlert },
  { id: "slo", label: "SLO", icon: Gauge },
  { id: "configgen", label: "Nginx/Unit", icon: ServerCog },
  { id: "regexlog", label: "Regex", icon: Regex },
  { id: "infradiagram", label: "Infra Canvas", icon: Workflow },
];

export function Navbar({ activeTool, onSelectTool }: NavbarProps) {
  const renderPill = (tool: {
    id: ToolId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }) => {
    const Icon = tool.icon;
    const active = activeTool === tool.id;
    return (
      <button
        key={tool.id}
        type="button"
        onClick={() => onSelectTool(tool.id)}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer",
          active
            ? "bg-zinc-800 text-emerald-300 shadow-sm border border-zinc-700/70"
            : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border border-transparent"
        )}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{tool.label}</span>
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-zinc-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 space-y-2">
        {/* Top Row: Brand + Actions */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectTool("home")}
            className="flex items-center gap-2.5 shrink-0 text-left cursor-pointer hover:opacity-90"
            title="DevOps Beat Home / Overview"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Terminal className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="leading-tight">
              <span className="font-semibold text-sm tracking-tight text-zinc-100">
                DevOps Beat
              </span>
              <span className="hidden sm:block text-[11px] text-zinc-500">
                Privacy-First Workbench
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-300 shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>100% Client-Side</span>
            </div>
            <a
              href="https://github.com/Tanishdrove/devops-beat"
              target="_blank"
              rel="noreferrer"
              aria-label="View source on GitHub"
              title="View source on GitHub"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>
            <ThemeToggle />
          </div>
        </div>

        {/* Two Clean Tool Rows (All 14 Tools Directly Accessible) */}
        <nav aria-label="DevOps Tools" className="flex flex-wrap items-center gap-1.5">
          <div className="no-scrollbar flex items-center gap-0.5 p-1 rounded-xl bg-zinc-900/90 border border-zinc-800 overflow-x-auto">
            {ROW_1_TOOLS.map(renderPill)}
          </div>
          <div className="no-scrollbar flex items-center gap-0.5 p-1 rounded-xl bg-zinc-900/90 border border-zinc-800 overflow-x-auto">
            {ROW_2_TOOLS.map(renderPill)}
          </div>
        </nav>
      </div>
    </header>
  );
}
