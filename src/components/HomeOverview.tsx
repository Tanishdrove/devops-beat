"use client";

import React from "react";
import {
  ArrowRight,
  Boxes,
  CalendarClock,
  Container,
  GitBranch,
  GitCompare,
  KeyRound,
  FileText,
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
];

export function HomeOverview({ onSelectTool }: HomeOverviewProps) {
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
            Nine everyday DevOps utilities in one fast, distraction-free sketch board.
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
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            9 Included Tools — Click any card to launch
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
                    Alt+{idx + 1} →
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
