"use client";

import React, { useSyncExternalStore } from "react";
import {
  ArrowRight,
  Boxes,
  CalendarClock,
  Container,
  GitBranch,
  GitCompare,
  KeyRound,
  FileText,
  ShieldAlert,
  Gauge,
  ServerCog,
  Regex,
  Workflow,
  Lock,
  Network,
  ShieldCheck,
  Terminal,
  Zap,
} from "lucide-react";
import type { ToolId } from "@/components/Navbar";

interface HomeOverviewProps {
  onSelectTool: (tool: ToolId) => void;
}

const FEATURES: {
  id: ToolId;
  title: string;
  badge: string;
  description: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}[] = [
  {
    id: "secrets",
    title: "Zero-Knowledge Secret Sharer",
    badge: "AES-256-GCM",
    description:
      "Share .env files, kubeconfigs, and SSH keys with client-side encryption. The decryption key stays in the URL #fragment.",
    highlights: [
      "1/3/5 burn views or TTL-only mode",
      "QR code & random passphrase generator",
      "Local .env → K8s Secret / gh / az CLI",
    ],
    icon: Lock,
    accent: "text-emerald-400",
  },
  {
    id: "cicd",
    title: "CI/CD Converter & DAG Studio",
    badge: "5 Platforms",
    description:
      "Convert pipelines between GitHub Actions, GitLab CI, Bitbucket, Azure DevOps, and Jenkinsfile with live DAG visualization.",
    highlights: [
      "29-task Azure Marketplace Library",
      "DevSecOps gates & Private Infra runners",
      "Monthly FinOps runner cost estimator",
    ],
    icon: GitBranch,
    accent: "text-amber-400",
  },
  {
    id: "dockerfile",
    title: "Dockerfile Analyzer & Auto-Fix",
    badge: "100% Local",
    description:
      "Catch instruction typos, unclosed JSON exec-form brackets, layer cache-busting, image bloat, and root user risks.",
    highlights: [
      "A–F grade & severity breakdown",
      "1-click Auto-Fix Issues + Undo",
      "Stack-aware .dockerignore generator",
    ],
    icon: Container,
    accent: "text-sky-400",
  },
  {
    id: "kubernetes",
    title: "Kubernetes & Helm Linter",
    badge: "PSS Profiles",
    description:
      "Lint multi-document YAML and Helm {{ }} templates for schema typos, deprecated APIs, missing limits, and security gaps.",
    highlights: [
      "Restricted vs. Baseline PSS profiles",
      "Key typo & misplaced container checks",
      "1-click Hardened Patch + Undo",
    ],
    icon: Boxes,
    accent: "text-emerald-400",
  },
  {
    id: "cron",
    title: "Cron & systemd Timer Debugger",
    badge: "UTC + Local",
    description:
      "Validate 5-field cron expressions and aliases, preview the next 10 execution times, and export systemd .timer units.",
    highlights: [
      "Relative countdowns (in Xm / Xh)",
      "Auto-converts to OnCalendar syntax",
      "1-click downloadable job.timer",
    ],
    icon: CalendarClock,
    accent: "text-purple-400",
  },
  {
    id: "cidr",
    title: "Multi-Cloud VPC CIDR & Topology",
    badge: "AWS / Azure / GCP",
    description:
      "Plan subnets with cloud-accurate reserved IP math, interactive network diagrams, Site-to-Site VPN overlap checks, and Terraform.",
    highlights: [
      "Click IGW, NAT, VPN & Subnets live",
      "Custom subnets + Next Free auto-pick",
      "Export topology PNG & vpc-subnets.tf",
    ],
    icon: Network,
    accent: "text-sky-400",
  },
  {
    id: "terraform",
    title: "Terraform Plan & Drift Analyzer",
    badge: "Risk Audit",
    description:
      "Paste raw terraform plan output to spotlight out-of-band drift, forced replacements (-/+), and destructive changes.",
    highlights: [
      "Auto-strips ANSI terminal color codes",
      "Filter by Drift, Replace, Destroy, Update",
      "1-click Markdown Copy PR Summary",
    ],
    icon: GitCompare,
    accent: "text-rose-400",
  },
  {
    id: "certjwt",
    title: "X.509 SSL Cert & JWT Decoder",
    badge: "100% Local",
    description:
      "Decode Kubernetes/OIDC JWT tokens and X.509 PEM certificates without sending sensitive tokens to external servers.",
    highlights: [
      "Live JWT expiry status & alg:none warning",
      "PEM Subject, Issuer, SANs & validity dates",
      "Zero external network calls",
    ],
    icon: KeyRound,
    accent: "text-sky-400",
  },
  {
    id: "postmortem",
    title: "SRE Incident Postmortem Builder",
    badge: "Markdown",
    description:
      "Draft structured blameless incident postmortems with 5 Whys, UTC timeline, and prioritized action items.",
    highlights: [
      "SEV-1/2/3 & duration metadata",
      "Dynamic UTC timeline & action items",
      "1-click Copy or Save postmortem.md",
    ],
    icon: FileText,
    accent: "text-amber-400",
  },
  {
    id: "iamrbac",
    title: "AWS IAM & K8s RBAC Analyzer",
    badge: "Least Privilege",
    description:
      "Inspect AWS IAM JSON policies and Kubernetes Role/ClusterRole YAML for wildcard and escalation risks.",
    highlights: [
      "Detects Action:* & Resource:* wildcards",
      "Flags PassRole / pods/exec / secrets",
      "Clean parsed permissions table",
    ],
    icon: ShieldAlert,
    accent: "text-rose-400",
  },
  {
    id: "slo",
    title: "SLO & Error Budget Calculator",
    badge: "Prometheus",
    description:
      "Compute daily, weekly, monthly, and annual downtime budgets and generate multi-window burn-rate alerts.",
    highlights: [
      "99.0% to 99.99% quick presets",
      "Exact error budget duration math",
      "Copyable Prometheus alert rules YAML",
    ],
    icon: Gauge,
    accent: "text-emerald-400",
  },
  {
    id: "configgen",
    title: "Nginx & systemd Unit Generator",
    badge: "Hardened",
    description:
      "Generate production Nginx reverse-proxy configs and security-hardened systemd .service units.",
    highlights: [
      "TLS redirect, WebSockets & rate limits",
      "NoNewPrivileges & ProtectSystem=strict",
      "1-click Copy or Save config file",
    ],
    icon: ServerCog,
    accent: "text-sky-400",
  },
  {
    id: "regexlog",
    title: "DevOps Log & Regex Tester",
    badge: "100% Local",
    description:
      "Test regexes and named capture groups against Nginx access logs, K8s pod lists, and SemVer tags.",
    highlights: [
      "Built-in Nginx, IPv4, K8s & SemVer presets",
      "Highlights named capture groups",
      "Instant local match extraction",
    ],
    icon: Regex,
    accent: "text-purple-400",
  },
  {
    id: "infradiagram",
    title: "Cloud Infra Diagram Builder",
    badge: "AWS / Azure / GCP",
    description:
      "Drag-and-drop architecture canvas with AWS, Azure, GCP, and K8s nodes, starter templates, and PNG/Mermaid export.",
    highlights: [
      "27 multi-cloud & K8s service icons",
      "AWS, Azure & GCP starter templates",
      "Export PNG & GitHub Mermaid flowchart",
    ],
    icon: Workflow,
    accent: "text-emerald-400",
  },
];

const EMPTY_RECENT: ToolId[] = [];

function getRecentSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  return window.localStorage.getItem("devops-beat:recent-tools") || "[]";
}

export function HomeOverview({ onSelectTool }: HomeOverviewProps) {
  const recentRaw = useSyncExternalStore(
    () => () => {},
    getRecentSnapshot,
    () => "[]"
  );
  let recentIds: ToolId[] = EMPTY_RECENT;
  try {
    const parsed = JSON.parse(recentRaw) as ToolId[];
    if (Array.isArray(parsed)) recentIds = parsed;
  } catch {
    recentIds = EMPTY_RECENT;
  }
  const recentTools = recentIds
    .map((id) => FEATURES.find((f) => f.id === id))
    .filter((f): f is (typeof FEATURES)[number] => Boolean(f));

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-medium text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            100% Client-Side Analyzers
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-xs font-medium text-amber-300">
            <Zap className="w-3.5 h-3.5" />
            Zero-Knowledge Secrets
          </span>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
            DevOps Beat — Privacy-First DevOps Workbench
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            Fourteen everyday DevOps utilities in one fast, distraction-free sketch board.
            Your Dockerfiles, Kubernetes manifests, CI/CD pipelines, Terraform plans, and{" "}
            <code className="text-emerald-400">.env</code> files are processed right in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onSelectTool("secrets")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Share an Encrypted Secret
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTool("cicd")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-200 font-medium text-xs sm:text-sm cursor-pointer"
          >
            <Terminal className="w-4 h-4 text-amber-400" />
            Open CI/CD &amp; DAG Studio
          </button>
          <a
            href="https://github.com/Tanishdrove/devops-beat"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-200 font-medium text-xs sm:text-sm"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            GitHub Repo
          </a>
        </div>
      </section>

      {/* Recently Used Tools */}
      {recentTools.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Recently Used
          </h2>
          <div className="flex flex-wrap gap-2">
            {recentTools.map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onSelectTool(f.id)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-800 bg-zinc-900/80 hover:bg-zinc-800 text-xs font-medium text-zinc-100 cursor-pointer"
                >
                  <Icon className={`w-3.5 h-3.5 ${f.accent}`} />
                  <span>{f.title}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Feature Cards Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            14 Included Tools — Click any card to launch
          </h2>
          <span className="hidden sm:inline text-xs text-zinc-500">
            Shortcuts: <code className="text-zinc-300">Ctrl+K</code> or{" "}
            <code className="text-zinc-300">Alt+1..9</code>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectTool(f.id)}
                className="group text-left rounded-xl border border-zinc-800 bg-zinc-900/75 hover:bg-zinc-900 p-5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                        <Icon className={`w-4 h-4 ${f.accent}`} />
                      </div>
                      <span className="text-sm font-bold text-zinc-100">
                        {f.title}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-zinc-950 border border-zinc-800 text-zinc-400 shrink-0">
                      {f.badge}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {f.description}
                  </p>

                  <ul className="space-y-1 text-[11px] text-zinc-300">
                    {f.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-1.5">
                        <span className="text-emerald-400">•</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80 text-xs font-medium text-emerald-400">
                  <span>Open tool</span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {idx < 9 ? `Alt+${idx + 1} →` : "Launch →"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
