"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Navbar, type ToolId } from "@/components/Navbar";
import { SecretSharer } from "@/components/tools/SecretSharer";
import { CicdStudio } from "@/components/tools/CicdStudio";
import { DockerfileAnalyzer } from "@/components/tools/DockerfileAnalyzer";
import { KubernetesLinter } from "@/components/tools/KubernetesLinter";
import { CronDebugger } from "@/components/tools/CronDebugger";
import { CidrPlanner } from "@/components/tools/CidrPlanner";
import { TerraformPlanAnalyzer } from "@/components/tools/TerraformPlanAnalyzer";
import { CertJwtDecoder } from "@/components/tools/CertJwtDecoder";
import { PostmortemBuilder } from "@/components/tools/PostmortemBuilder";
import { IamRbacAnalyzer } from "@/components/tools/IamRbacAnalyzer";
import { SloCalculator } from "@/components/tools/SloCalculator";
import { ConfigGenerator } from "@/components/tools/ConfigGenerator";
import { RegexLogTester } from "@/components/tools/RegexLogTester";
import { InfraDiagramBuilder } from "@/components/tools/InfraDiagramBuilder";
import { HomeOverview } from "@/components/HomeOverview";
import { CommandPalette } from "@/components/CommandPalette";
import { TOOL_SEO_BY_ID } from "@/lib/seo/tools";

const VALID_TOOLS = new Set<ToolId>([
  "home",
  "secrets",
  "cicd",
  "dockerfile",
  "kubernetes",
  "cron",
  "cidr",
  "terraform",
  "certjwt",
  "postmortem",
  "iamrbac",
  "slo",
  "configgen",
  "regexlog",
  "infradiagram",
]);

function toolUrl(tool: ToolId): string {
  if (tool === "home") return "/";
  const seo = TOOL_SEO_BY_ID[tool];
  return seo ? `/tools/${seo.slug}` : `/?tool=${tool}`;
}

interface WorkbenchAppProps {
  initialTool?: ToolId;
  /** Server-rendered SEO content, shown only while the initial tool is active. */
  children?: React.ReactNode;
}

export function WorkbenchApp({
  initialTool = "home",
  children,
}: WorkbenchAppProps) {
  const [activeTool, setActiveTool] = useState<ToolId>(initialTool);
  // Tools use browser-only/time-based values, so render them after hydration.
  // The server HTML still contains the SEO article, headings and links.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Support legacy /?tool=xyz links without useSearchParams (keeps / static).
  useEffect(() => {
    if (initialTool !== "home") return;
    const legacy = new URLSearchParams(window.location.search).get(
      "tool"
    ) as ToolId | null;
    if (legacy && VALID_TOOLS.has(legacy) && legacy !== "home") {
      requestAnimationFrame(() => setActiveTool(legacy));
    }
  }, [initialTool]);

  const handleSelectTool = (tool: ToolId) => {
    setActiveTool(tool);
    window.history.replaceState(null, "", toolUrl(tool));
    document.title =
      tool === "home"
        ? "DevOps Beat — Free Online DevOps Tools (Privacy-First)"
        : `${TOOL_SEO_BY_ID[tool]?.metaTitle ?? "DevOps Beat"} | DevOps Beat`;
    if (tool !== "home") {
      try {
        const raw = window.localStorage.getItem("devops-beat:recent-tools");
        const prev = raw ? (JSON.parse(raw) as ToolId[]) : [];
        const next = [tool, ...prev.filter((t) => t !== tool)].slice(0, 4);
        window.localStorage.setItem(
          "devops-beat:recent-tools",
          JSON.stringify(next)
        );
      } catch {
        // ignore storage errors
      }
    }
  };

  // Keyboard shortcuts: Alt+0..9 to switch tools instantly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const map: Record<string, ToolId> = {
        "0": "home",
        "1": "secrets",
        "2": "cicd",
        "3": "dockerfile",
        "4": "kubernetes",
        "5": "cron",
        "6": "cidr",
        "7": "terraform",
        "8": "certjwt",
        "9": "postmortem",
      };
      if (map[e.key]) {
        e.preventDefault();
        handleSelectTool(map[e.key]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-zinc-100">
      <CommandPalette onSelectTool={handleSelectTool} />
      <Navbar activeTool={activeTool} onSelectTool={handleSelectTool} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        {activeTool === "home" && <HomeOverview onSelectTool={handleSelectTool} />}
        {mounted && activeTool === "secrets" && <SecretSharer />}
        {mounted && activeTool === "cicd" && <CicdStudio />}
        {mounted && activeTool === "dockerfile" && <DockerfileAnalyzer />}
        {mounted && activeTool === "kubernetes" && <KubernetesLinter />}
        {mounted && activeTool === "cron" && <CronDebugger />}
        {mounted && activeTool === "cidr" && <CidrPlanner />}
        {mounted && activeTool === "terraform" && <TerraformPlanAnalyzer />}
        {mounted && activeTool === "certjwt" && <CertJwtDecoder />}
        {mounted && activeTool === "postmortem" && <PostmortemBuilder />}
        {mounted && activeTool === "iamrbac" && <IamRbacAnalyzer />}
        {mounted && activeTool === "slo" && <SloCalculator />}
        {mounted && activeTool === "configgen" && <ConfigGenerator />}
        {mounted && activeTool === "regexlog" && <RegexLogTester />}
        {mounted && activeTool === "infradiagram" && <InfraDiagramBuilder />}

        {activeTool === initialTool && children}
      </main>

      <footer className="border-t border-zinc-900 py-4 px-4 sm:px-6 text-center text-[11px] text-zinc-500">
        DevOps Beat — Analyzers &amp; converters run 100% in your browser. Secrets are AES-256-GCM encrypted client-side. Tip: Press{" "}
        <kbd className="px-1 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
          Ctrl+K
        </kbd>{" "}
        or{" "}
        <kbd className="px-1 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
          Alt+1..9
        </kbd>{" "}
        to switch tools.
      </footer>
    </div>
  );
}
