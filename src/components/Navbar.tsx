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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

export type ToolId =
  | "secrets"
  | "cicd"
  | "dockerfile"
  | "kubernetes"
  | "cron"
  | "cidr"
  | "terraform";

interface NavbarProps {
  activeTool: ToolId;
  onSelectTool: (tool: ToolId) => void;
}

const TOOLS: {
  id: ToolId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "secrets", label: "Secret Sharer", shortLabel: "Secrets", icon: Lock },
  { id: "cicd", label: "CI/CD & DAG", shortLabel: "CI/CD", icon: GitBranch },
  { id: "dockerfile", label: "Dockerfile Lint", shortLabel: "Docker", icon: Container },
  { id: "kubernetes", label: "K8s / Helm Lint", shortLabel: "K8s", icon: Boxes },
  { id: "cron", label: "Cron / systemd", shortLabel: "Cron", icon: CalendarClock },
  { id: "cidr", label: "VPC CIDR", shortLabel: "CIDR", icon: Network },
  { id: "terraform", label: "TF Plan / Drift", shortLabel: "TF Plan", icon: GitCompare },
];

export function Navbar({ activeTool, onSelectTool }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <Terminal className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="leading-tight">
            <span className="font-semibold text-sm tracking-tight text-zinc-100">
              DevOps Beat
            </span>
            <span className="hidden md:block text-[11px] text-zinc-500">
              Privacy-First Workbench
            </span>
          </div>
        </div>

        {/* Tool Switcher */}
        <nav
          aria-label="DevOps Tools"
          className="flex items-center gap-1 p-1 rounded-xl bg-zinc-900/90 border border-zinc-800 overflow-x-auto"
        >
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer",
                  active
                    ? "bg-zinc-800 text-emerald-300 shadow-sm border border-zinc-700/70"
                    : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border border-transparent"
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">{tool.label}</span>
                <span className="sm:hidden">{tool.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Privacy Badge & Theme Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-300 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>100% Client-Side</span>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
