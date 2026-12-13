"use client";

import React, { useEffect, useRef, useState } from "react";
import {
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
  ChevronDown,
  Search,
  Menu,
  X,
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

interface ToolNavItem {
  id: ToolId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOOL_GROUPS: { id: string; label: string; tools: ToolNavItem[] }[] = [
  {
    id: "sec",
    label: "Security",
    tools: [
      { id: "secrets", label: "Secret Sharer", icon: Lock },
      { id: "certjwt", label: "Cert / JWT Decoder", icon: KeyRound },
      { id: "iamrbac", label: "IAM / RBAC", icon: ShieldAlert },
    ],
  },
  {
    id: "code",
    label: "CI/CD & Containers",
    tools: [
      { id: "cicd", label: "CI/CD & DAG", icon: GitBranch },
      { id: "dockerfile", label: "Dockerfile Lint", icon: Container },
      { id: "kubernetes", label: "K8s / Helm Lint", icon: Boxes },
    ],
  },
  {
    id: "cloud",
    label: "Cloud & IaC",
    tools: [
      { id: "infradiagram", label: "Infra Canvas", icon: Workflow },
      { id: "cidr", label: "VPC CIDR", icon: Network },
      { id: "terraform", label: "TF Plan / Drift", icon: GitCompare },
      { id: "configgen", label: "Nginx / systemd", icon: ServerCog },
    ],
  },
  {
    id: "sre",
    label: "SRE & Logs",
    tools: [
      { id: "cron", label: "Cron / Timer", icon: CalendarClock },
      { id: "slo", label: "SLO / Error Budget", icon: Gauge },
      { id: "postmortem", label: "Postmortem", icon: FileText },
      { id: "regexlog", label: "Log & Regex", icon: Regex },
    ],
  },
];

export function Navbar({ activeTool, onSelectTool }: NavbarProps) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const pickTool = (id: ToolId) => {
    onSelectTool(id);
    setOpenGroup(null);
    setMobileOpen(false);
  };

  const openPalette = () => {
    window.dispatchEvent(new Event("devops-beat:open-palette"));
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-zinc-800/90 bg-zinc-950"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => pickTool("home")}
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
            <span className="hidden lg:block text-[10px] text-zinc-500">
              Privacy-First Workbench
            </span>
          </div>
        </button>

        {/* Desktop Categorized Nav */}
        <nav aria-label="DevOps Tools" className="hidden md:flex items-center gap-1">
          {TOOL_GROUPS.map((group) => {
            const hasActive = group.tools.some((t) => t.id === activeTool);
            const isOpen = openGroup === group.id;
            return (
              <div key={group.id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenGroup(isOpen ? null : group.id)}
                  aria-expanded={isOpen}
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer",
                    hasActive
                      ? "bg-zinc-800 text-emerald-300 border border-zinc-700/70"
                      : "text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/60 border border-transparent"
                  )}
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={cn("w-3.5 h-3.5 transition-transform", isOpen && "rotate-180")}
                  />
                </button>
                {isOpen && (
                  <div className="absolute left-0 top-full mt-1.5 w-52 rounded-xl border border-zinc-800 bg-zinc-900 p-1.5 shadow-xl z-50">
                    {group.tools.map((tool) => {
                      const Icon = tool.icon;
                      const active = activeTool === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => pickTool(tool.id)}
                          className={cn(
                            "w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-left cursor-pointer",
                            active
                              ? "bg-emerald-500/15 text-emerald-300 font-semibold"
                              : "text-zinc-200 hover:bg-zinc-800"
                          )}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span>{tool.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={openPalette}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-xs text-zinc-300 cursor-pointer"
            title="Search tools (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden lg:inline px-1 py-0.5 text-[10px] font-mono rounded bg-zinc-950 border border-zinc-800 text-zinc-400">
              Ctrl+K
            </kbd>
          </button>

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

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle tools menu"
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Tools Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-zinc-950 px-4 py-3 space-y-3 max-h-[75vh] overflow-y-auto">
          {TOOL_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {group.label}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {group.tools.map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => pickTool(tool.id)}
                      className={cn(
                        "flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs text-left cursor-pointer",
                        active
                          ? "bg-zinc-800 border-emerald-500/40 text-emerald-300 font-semibold"
                          : "bg-zinc-900/70 border-zinc-800 text-zinc-200"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}
