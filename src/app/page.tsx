"use client";

import React, { useState } from "react";
import { Navbar, type ToolId } from "@/components/Navbar";
import { SecretSharer } from "@/components/tools/SecretSharer";
import { CicdStudio } from "@/components/tools/CicdStudio";
import { DockerfileAnalyzer } from "@/components/tools/DockerfileAnalyzer";
import { KubernetesLinter } from "@/components/tools/KubernetesLinter";

export default function HomePage() {
  const [activeTool, setActiveTool] = useState<ToolId>("secrets");

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950 text-zinc-100">
      <Navbar activeTool={activeTool} onSelectTool={setActiveTool} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
        {activeTool === "secrets" && <SecretSharer />}
        {activeTool === "cicd" && <CicdStudio />}
        {activeTool === "dockerfile" && <DockerfileAnalyzer />}
        {activeTool === "kubernetes" && <KubernetesLinter />}
      </main>

      <footer className="border-t border-zinc-900 py-4 px-4 sm:px-6 text-center text-[11px] text-zinc-500">
        DevOps Beat — Analyzers &amp; converters run 100% in your browser. Secrets are AES-256-GCM encrypted client-side.
      </footer>
    </div>
  );
}
