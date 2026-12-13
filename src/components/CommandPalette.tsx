"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  Lock,
  GitBranch,
  Container,
  Boxes,
  CalendarClock,
  Network,
  GitCompare,
  Home,
  KeyRound,
  FileText,
  ShieldAlert,
  Gauge,
  ServerCog,
  Regex,
  Workflow,
  SunMoon,
} from "lucide-react";
import type { ToolId } from "@/components/Navbar";

interface CommandPaletteProps {
  onSelectTool: (tool: ToolId) => void;
}

const COMMANDS: {
  id: string;
  label: string;
  hint: string;
  tool?: ToolId;
  action?: "theme";
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "home",
    label: "Home / Overview",
    hint: "Alt+0 • All 14 tools & features",
    tool: "home",
    icon: Home,
  },
  {
    id: "secrets",
    label: "Zero-Knowledge Secret Sharer",
    hint: "Alt+1 • .env, kubeconfig, SSH keys",
    tool: "secrets",
    icon: Lock,
  },
  {
    id: "cicd",
    label: "CI/CD Converter & DAG Visualizer",
    hint: "Alt+2 • GitHub, GitLab, Bitbucket, Azure, Jenkins",
    tool: "cicd",
    icon: GitBranch,
  },
  {
    id: "dockerfile",
    label: "Dockerfile Best-Practice Analyzer",
    hint: "Alt+3 • Lint, Auto-Fix & .dockerignore",
    tool: "dockerfile",
    icon: Container,
  },
  {
    id: "kubernetes",
    label: "Kubernetes & Helm Manifest Linter",
    hint: "Alt+4 • PSS Profiles & Hardened Patch",
    tool: "kubernetes",
    icon: Boxes,
  },
  {
    id: "cron",
    label: "Cron & systemd Timer Debugger",
    hint: "Alt+5 • Next 10 runs & OnCalendar",
    tool: "cron",
    icon: CalendarClock,
  },
  {
    id: "cidr",
    label: "Multi-Cloud VPC CIDR & Topology Planner",
    hint: "Alt+6 • AWS, Azure, GCP & Terraform",
    tool: "cidr",
    icon: Network,
  },
  {
    id: "terraform",
    label: "Terraform Plan & Drift Analyzer",
    hint: "Alt+7 • Spot drift, replacements & destroys",
    tool: "terraform",
    icon: GitCompare,
  },
  {
    id: "certjwt",
    label: "X.509 SSL Cert & JWT Decoder",
    hint: "Alt+8 • Inspect PEM certs & JWT claims",
    tool: "certjwt",
    icon: KeyRound,
  },
  {
    id: "postmortem",
    label: "SRE Incident Postmortem Builder",
    hint: "Alt+9 • 5 Whys, UTC timeline & Markdown",
    tool: "postmortem",
    icon: FileText,
  },
  {
    id: "iamrbac",
    label: "AWS IAM & K8s RBAC Analyzer",
    hint: "Flag wildcards & privilege escalation",
    tool: "iamrbac",
    icon: ShieldAlert,
  },
  {
    id: "slo",
    label: "SLO & Error Budget Calculator",
    hint: "Downtime budgets & Prometheus alerts",
    tool: "slo",
    icon: Gauge,
  },
  {
    id: "configgen",
    label: "Nginx & systemd Unit Generator",
    hint: "TLS proxy & hardened .service units",
    tool: "configgen",
    icon: ServerCog,
  },
  {
    id: "regexlog",
    label: "DevOps Log & Regex Tester",
    hint: "Test patterns on Nginx & K8s logs",
    tool: "regexlog",
    icon: Regex,
  },
  {
    id: "infradiagram",
    label: "Cloud Infra Diagram Builder",
    hint: "AWS, Azure, GCP canvas + PNG/Mermaid",
    tool: "infradiagram",
    icon: Workflow,
  },
  {
    id: "theme",
    label: "Toggle Light / Dark Mode",
    hint: "Switch workbench appearance",
    action: "theme",
    icon: SunMoon,
  },
];

export function CommandPalette({ onSelectTool }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
        setQuery("");
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => {
      setOpen(true);
      setQuery("");
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("devops-beat:open-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("devops-beat:open-palette", onOpen);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter(
      (c) =>
        c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
  }, [query]);

  const runCommand = (cmd: (typeof COMMANDS)[number]) => {
    if (cmd.tool) {
      onSelectTool(cmd.tool);
    } else if (cmd.action === "theme") {
      const isDark = document.documentElement.classList.contains("dark");
      const next = isDark ? "light" : "dark";
      document.documentElement.classList.remove("dark", "light");
      document.documentElement.classList.add(next);
      localStorage.setItem("devops-beat-theme", next);
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-24 px-4"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-800">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a tool or action..."
            autoFocus
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-zinc-800 text-zinc-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-zinc-800/60">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No matching commands
            </div>
          ) : (
            filtered.map((cmd) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => runCommand(cmd)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-zinc-800/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs font-medium text-zinc-100 truncate">
                      {cmd.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400 shrink-0">
                    {cmd.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
