"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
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

function WorkbenchContent() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("tool") as ToolId | null;
  const [activeTool, setActiveTool] = useState<ToolId>(
    initialParam && VALID_TOOLS.has(initialParam) ? initialParam : "home"
  );

  const handleSelectTool = (tool: ToolId) => {
    setActiveTool(tool);
    window.history.replaceState(
      null,
      "",
      tool === "home" ? "/" : `/?tool=${tool}`
    );
  };

  // Keyboard shortcuts: Alt+0..7 to switch tools instantly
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
        setActiveTool(map[e.key]);
        window.history.replaceState(
          null,
          "",
          map[e.key] === "home" ? "/" : `/?tool=${map[e.key]}`
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-zinc-100">
      <CommandPalette onSelectTool={handleSelectTool} />
      <Navbar activeTool={activeTool} onSelectTool={handleSelectTool} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        {activeTool === "home" && <HomeOverview onSelectTool={handleSelectTool} />}
        {activeTool === "secrets" && <SecretSharer />}
        {activeTool === "cicd" && <CicdStudio />}
        {activeTool === "dockerfile" && <DockerfileAnalyzer />}
        {activeTool === "kubernetes" && <KubernetesLinter />}
        {activeTool === "cron" && <CronDebugger />}
        {activeTool === "cidr" && <CidrPlanner />}
        {activeTool === "terraform" && <TerraformPlanAnalyzer />}
        {activeTool === "certjwt" && <CertJwtDecoder />}
        {activeTool === "postmortem" && <PostmortemBuilder />}
        {activeTool === "iamrbac" && <IamRbacAnalyzer />}
        {activeTool === "slo" && <SloCalculator />}
        {activeTool === "configgen" && <ConfigGenerator />}
        {activeTool === "regexlog" && <RegexLogTester />}
        {activeTool === "infradiagram" && <InfraDiagramBuilder />}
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

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-transparent text-zinc-400 flex items-center justify-center text-sm">
          Loading DevOps Beat...
        </div>
      }
    >
      <WorkbenchContent />
    </Suspense>
  );
}
