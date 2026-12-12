"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
  MarkerType,
  Position,
} from "@xyflow/react";
import dagre from "dagre";
import { ArrowRightLeft, Clock, Flame, GitBranch, Code2, Plus, Search, ChevronDown, ChevronUp, ImageDown, ShieldCheck, Server } from "lucide-react";
import { exportElementAsPng } from "@/lib/exportImage";
import { CodeEditor } from "@/components/CodeEditor";
import {
  applyDevSecOpsToIR,
  detectPipelineFormat,
  parsePipeline,
  SECURITY_GATE_CATALOG,
  serializePipeline,
  type CicdFormat,
  type PipelineIR,
  type SecurityGateId,
} from "@/lib/cicd/converter";
import {
  AZURE_MARKETPLACE_TASKS,
  AZURE_TASK_CATEGORIES,
  type AzureTaskCategory,
} from "@/lib/cicd/azureTasks";
import { cn } from "@/lib/utils";

const SAMPLES: Record<CicdFormat, string> = {
  github: `name: Production CI/CD
on: [push, pull_request]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm run lint
  unit_test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm test
  build_image:
    runs-on: ubuntu-latest
    needs: [lint, unit_test]
    steps:
      - run: docker build -t app:sha .
  e2e_tests:
    runs-on: ubuntu-latest
    needs: [build_image]
    steps:
      - run: npx playwright test
  deploy_prod:
    runs-on: ubuntu-latest
    needs: [e2e_tests]
    steps:
      - run: helm upgrade --install app ./chart`,
  gitlab: `stages:
  - verify
  - build
  - deploy

lint:
  stage: verify
  script:
    - npm ci && npm run lint

unit_test:
  stage: verify
  script:
    - npm test

docker_build:
  stage: build
  needs: [lint, unit_test]
  script:
    - docker build -t registry/app:latest .

deploy_prod:
  stage: deploy
  needs: [docker_build]
  script:
    - kubectl apply -f k8s/`,
  jenkins: `pipeline {
  agent any
  stages {
    stage('Checkout & Lint') {
      steps {
        sh 'npm ci && npm run lint'
      }
    }
    stage('Test') {
      steps {
        sh 'npm test'
      }
    }
    stage('Build Docker') {
      steps {
        sh 'docker build -t app:latest .'
      }
    }
    stage('Deploy') {
      steps {
        sh 'helm upgrade --install app ./chart'
      }
    }
  }
}`,
  bitbucket: `image: node:22-alpine
pipelines:
  default:
    - parallel:
        - step:
            name: Lint
            script:
              - npm ci
              - npm run lint
        - step:
            name: Unit Tests
            script:
              - npm ci
              - npm test
    - step:
        name: Build Image
        script:
          - docker build -t app:latest .
    - step:
        name: Deploy Prod
        script:
          - helm upgrade --install app ./chart`,
  azure: `trigger:
  - main
pool:
  vmImage: ubuntu-latest
stages:
  - stage: Verify
    jobs:
      - job: lint_and_test
        displayName: Lint & Unit Tests
        steps:
          - task: NodeTool@0
            displayName: Use Node.js 22.x
            inputs:
              versionSpec: 22.x
          - script: npm ci && npm run lint && npm test
          - task: PublishTestResults@2
            displayName: Publish Test Results
            inputs:
              testResultsFormat: JUnit
              testResultsFiles: "**/junit.xml"
      - job: security_scan
        displayName: SonarQube Scan
        steps:
          - task: SonarQubeAnalyze@6
            displayName: Run SonarQube Analysis
  - stage: Build
    dependsOn: Verify
    jobs:
      - job: docker_build
        displayName: Build & Push Image
        steps:
          - task: Docker@2
            displayName: Docker buildAndPush
            inputs:
              command: buildAndPush
              repository: myorg/app
              dockerfile: Dockerfile
  - stage: Deploy
    dependsOn: Build
    jobs:
      - job: deploy_aks
        displayName: Deploy to AKS
        steps:
          - task: HelmDeploy@0
            displayName: Helm Upgrade
            inputs:
              command: upgrade
              chartType: FilePath
              chartPath: ./chart`,
};

function buildGraph(ir: PipelineIR): { nodes: Node[]; edges: Edge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 45, ranksep: 80 });

  const critSet = new Set(ir.criticalPath);

  for (const job of ir.jobs) {
    g.setNode(job.id, { width: 190, height: 68 });
  }

  for (const job of ir.jobs) {
    for (const dep of job.needs) {
      g.setEdge(dep, job.id);
    }
  }

  dagre.layout(g);

  const nodes: Node[] = ir.jobs.map((job) => {
    const pos = g.node(job.id);
    const isCritical = critSet.has(job.id);
    return {
      id: job.id,
      position: { x: pos.x - 95, y: pos.y - 34 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        label: (
          <div className="text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-zinc-100 truncate">
                {job.name}
              </span>
              {isCritical && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium shrink-0">
                  Critical
                </span>
              )}
            </div>
            <div className="text-[10px] text-zinc-400 mt-1 flex items-center gap-2">
              <span>{job.steps.length} step(s)</span>
              <span>•</span>
              <span>~{job.estMinutes}m</span>
            </div>
          </div>
        ),
      },
      style: {
        width: 190,
        borderRadius: 12,
        padding: "10px 12px",
        background: isCritical
          ? "color-mix(in srgb, var(--color-amber-400) 10%, var(--color-zinc-900))"
          : "var(--color-zinc-900)",
        border: isCritical
          ? "2px solid var(--color-amber-400)"
          : "2px solid var(--sketch-border, #475569)",
        boxShadow: "3px 3px 0px var(--sketch-shadow, #020617)",
      },
    };
  });

  const edges: Edge[] = [];
  for (const job of ir.jobs) {
    for (const dep of job.needs) {
      const isCritEdge = critSet.has(dep) && critSet.has(job.id);
      edges.push({
        id: `${dep}->${job.id}`,
        source: dep,
        target: job.id,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: isCritEdge ? "#f59e0b" : "#71717a",
        },
        style: {
          stroke: isCritEdge ? "#f59e0b" : "#52525b",
          strokeWidth: isCritEdge ? 2 : 1.5,
        },
      });
    }
  }

  return { nodes, edges };
}

export function CicdStudio() {
  const [sourceFormat, setSourceFormat] = useState<CicdFormat>("github");
  const [targetFormat, setTargetFormat] = useState<CicdFormat>("gitlab");
  const [code, setCode] = useState(SAMPLES.github);
  const [rightTab, setRightTab] = useState<"dag" | "converted">("dag");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [showTaskPicker, setShowTaskPicker] = useState(true);
  const [taskSearch, setTaskSearch] = useState("");
  const [taskCategory, setTaskCategory] = useState<AzureTaskCategory>("All");
  const [customTaskName, setCustomTaskName] = useState("");
  const [selectedGates, setSelectedGates] = useState<SecurityGateId[]>([]);
  const [privateInfra, setPrivateInfra] = useState(false);
  const [runsPerDay, setRunsPerDay] = useState(20);
  const dagContainerRef = useRef<HTMLDivElement>(null);

  const toggleGate = (id: SecurityGateId) => {
    setSelectedGates((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const filteredAzureTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return AZURE_MARKETPLACE_TASKS.filter((t) => {
      if (taskCategory !== "All" && t.category !== taskCategory) return false;
      if (!q) return true;
      return (
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [taskSearch, taskCategory]);

  const handleInsertCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTaskName.trim();
    if (!cleaned) return;
    const snippet = `          - task: ${cleaned}\n            displayName: Run ${cleaned}`;
    setCode((prev) => `${prev.trimEnd()}\n${snippet}`);
    setCustomTaskName("");
  };

  const baseIr = useMemo(() => parsePipeline(code, sourceFormat), [code, sourceFormat]);
  const ir = useMemo(
    () =>
      applyDevSecOpsToIR(baseIr, {
        gates: selectedGates,
        privateInfra,
      }),
    [baseIr, selectedGates, privateInfra]
  );
  const detectedFormat = useMemo(() => detectPipelineFormat(code), [code]);
  const convertedCode = useMemo(
    () =>
      serializePipeline(ir, targetFormat, {
        gates: selectedGates,
        privateInfra,
      }),
    [ir, targetFormat, selectedGates, privateInfra]
  );

  const finops = useMemo(() => {
    const seqMin = ir.jobs.reduce((acc, j) => acc + j.estMinutes, 0);
    const savedMin = Math.max(0, seqMin - ir.totalCriticalMinutes);
    const monthlyMin = seqMin * Math.max(1, runsPerDay) * 22;
    const monthlyUsd = privateInfra ? 0 : monthlyMin * 0.008;
    return { seqMin, savedMin, monthlyMin, monthlyUsd };
  }, [ir.jobs, ir.totalCriticalMinutes, runsPerDay, privateInfra]);
  const graph = useMemo(() => buildGraph(ir), [ir]);
  const selectedJob = useMemo(
    () => ir.jobs.find((j) => j.id === selectedJobId) || null,
    [ir.jobs, selectedJobId]
  );
  const targetFilename =
    targetFormat === "github"
      ? "ci.yml"
      : targetFormat === "gitlab"
      ? ".gitlab-ci.yml"
      : targetFormat === "bitbucket"
      ? "bitbucket-pipelines.yml"
      : targetFormat === "azure"
      ? "azure-pipelines.yml"
      : "Jenkinsfile";

  const handleSourceChange = (fmt: CicdFormat) => {
    setSourceFormat(fmt);
    setCode(SAMPLES[fmt]);
    if (fmt === targetFormat) {
      setTargetFormat(fmt === "github" ? "gitlab" : "github");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            CI/CD Pipeline Converter &amp; DAG Visualizer
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Convert between GitHub Actions, GitLab CI, Bitbucket Pipelines, Azure DevOps, and Jenkinsfile, and spot critical-path bottlenecks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Source format"
            value={sourceFormat}
            onChange={(e) => handleSourceChange(e.target.value as CicdFormat)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 focus:outline-none"
          >
            <option value="github">From: GitHub Actions</option>
            <option value="gitlab">From: GitLab CI</option>
            <option value="bitbucket">From: Bitbucket Pipelines</option>
            <option value="azure">From: Azure DevOps</option>
            <option value="jenkins">From: Jenkinsfile</option>
          </select>

          <ArrowRightLeft className="w-3.5 h-3.5 text-zinc-500" />

          <select
            aria-label="Target format"
            value={targetFormat}
            onChange={(e) => setTargetFormat(e.target.value as CicdFormat)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 focus:outline-none"
          >
            <option value="github">To: GitHub Actions</option>
            <option value="gitlab">To: GitLab CI</option>
            <option value="bitbucket">To: Bitbucket Pipelines</option>
            <option value="azure">To: Azure DevOps</option>
            <option value="jenkins">To: Jenkinsfile</option>
          </select>
        </div>
      </div>

      {detectedFormat && detectedFormat !== sourceFormat && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-300">
          <span>
            This looks like a <strong className="uppercase">{detectedFormat}</strong> pipeline.
          </span>
          <button
            type="button"
            onClick={() => setSourceFormat(detectedFormat)}
            className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 font-medium cursor-pointer"
          >
            Switch source to {detectedFormat.toUpperCase()}
          </button>
        </div>
      )}

      {/* DevSecOps & Private Infra Bar */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-300 mr-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            DevSecOps Gates:
          </span>
          {SECURITY_GATE_CATALOG.map((g) => {
            const active = selectedGates.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGate(g.id)}
                className={cn(
                  "px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer",
                  active
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                )}
                title={`Inject ${g.label} (${g.phase})`}
              >
                {active ? "✓ " : "+ "}
                {g.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span>Runs/day:</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={runsPerDay}
              onChange={(e) => setRunsPerDay(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-xs font-mono text-zinc-200 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setPrivateInfra((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer shrink-0",
              privateInfra
                ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
            )}
            title="Target self-hosted / private VPC runners instead of public cloud agents"
          >
            <Server className="w-3.5 h-3.5" />
            {privateInfra ? "Private Infra Runners: ON" : "Runners: Public Cloud"}
          </button>
        </div>
      </div>

      {!ir.parseError && ir.jobs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 px-3.5 py-2 text-[11px] font-mono text-zinc-400">
          <span>
            Monthly CI Estimate ({runsPerDay} runs/day × 22d):{" "}
            <strong className="text-zinc-200">
              {finops.monthlyMin.toLocaleString()} min/mo
            </strong>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {finops.savedMin > 0 && (
              <span className="text-emerald-300">
                Parallelism saves {finops.savedMin}m/run
              </span>
            )}
            <span className={privateInfra ? "text-emerald-300" : "text-amber-300"}>
              Runner Fee: ${finops.monthlyUsd.toFixed(2)}/mo{" "}
              {privateInfra ? "(Self-Hosted)" : "(Public Linux @ $0.008/m)"}
            </span>
          </div>
        </div>
      )}

      {sourceFormat === "azure" && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
          <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-zinc-200">
                Azure Marketplace Task Library ({AZURE_MARKETPLACE_TASKS.length} presets)
              </span>
              <button
                type="button"
                onClick={() => setShowTaskPicker((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                {showTaskPicker ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Hide
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    Browse
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleInsertCustomTask} className="flex items-center gap-1.5">
              <input
                type="text"
                value={customTaskName}
                onChange={(e) => setCustomTaskName(e.target.value)}
                placeholder="Custom: e.g. MyTask@1"
                className="px-2.5 py-1 text-[11px] font-mono rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-sky-500/50 w-44"
              />
              <button
                type="submit"
                disabled={!customTaskName.trim()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500/15 border border-sky-500/30 hover:bg-sky-500/25 disabled:opacity-40 text-[11px] font-medium text-sky-300 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Add
              </button>
            </form>
          </div>

          {showTaskPicker && (
            <div className="p-3 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Search tasks (Docker, Trivy, Cache, K8s...)"
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-sky-500/50"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {AZURE_TASK_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTaskCategory(cat)}
                      className={cn(
                        "px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
                        taskCategory === cat
                          ? "bg-zinc-700 text-white"
                          : "text-zinc-400 hover:bg-zinc-800"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {filteredAzureTasks.length === 0 ? (
                  <span className="text-xs text-zinc-500 py-1">
                    No matching preset — use the custom <code className="text-sky-300">Task@Version</code> box above!
                  </span>
                ) : (
                  filteredAzureTasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setCode((prev) => `${prev.trimEnd()}\n${t.yamlSnippet}`)
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] font-mono text-sky-300 transition-colors cursor-pointer"
                      title={`${t.category}: ${t.description}`}
                    >
                      <Plus className="w-3 h-3 shrink-0" />
                      {t.label}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditor
          label={`Source (${sourceFormat.toUpperCase()})`}
          value={code}
          onChange={setCode}
          minHeight="h-[480px]"
        />

        <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[522px]">
          <div className="px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800">
              <button
                type="button"
                onClick={() => setRightTab("dag")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                  rightTab === "dag"
                    ? "bg-zinc-800 text-amber-300"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <GitBranch className="w-3.5 h-3.5" />
                DAG Visualizer
              </button>
              <button
                type="button"
                onClick={() => setRightTab("converted")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                  rightTab === "converted"
                    ? "bg-zinc-800 text-emerald-300"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <Code2 className="w-3.5 h-3.5" />
                Converted ({targetFormat})
              </button>
            </div>

            {!ir.parseError && ir.jobs.length > 0 && (
              <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Flame className="w-3.5 h-3.5" />
                  Critical path: {ir.criticalPath.length} jobs
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  ~{ir.totalCriticalMinutes}m est.
                </span>
                {rightTab === "dag" && (
                  <button
                    type="button"
                    onClick={() =>
                      dagContainerRef.current &&
                      exportElementAsPng(dagContainerRef.current, "cicd-dag.png")
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                    title="Export DAG as PNG"
                  >
                    <ImageDown className="w-3 h-3" />
                    PNG
                  </button>
                )}
              </div>
            )}
          </div>

          {ir.parseError ? (
            <div className="p-6 text-xs text-rose-300 font-mono">
              Parse error: {ir.parseError}
            </div>
          ) : rightTab === "dag" ? (
            <div className="flex-1 flex flex-col bg-zinc-950/70">
              <div ref={dagContainerRef} className="flex-1 bg-zinc-950">
                <ReactFlow
                  nodes={graph.nodes}
                  edges={graph.edges}
                  onNodeClick={(_e, node) => setSelectedJobId(node.id)}
                  fitView
                  proOptions={{ hideAttribution: true }}
                >
                  <Background color="#27272a" gap={18} />
                  <Controls />
                </ReactFlow>
              </div>
              {selectedJob && (
                <div className="border-t border-zinc-800 bg-zinc-900/95 p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-zinc-100">
                      {selectedJob.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedJobId(null)}
                      className="text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[11px] text-zinc-400">
                    <span>Runner/Image: {selectedJob.image || "default"}</span>
                    <span>•</span>
                    <span>
                      Needs:{" "}
                      {selectedJob.needs.length > 0
                        ? selectedJob.needs.join(", ")
                        : "none (root)"}
                    </span>
                    <span>•</span>
                    <span>Est: ~{selectedJob.estMinutes}m</span>
                  </div>
                  <div className="font-mono text-[11px] text-emerald-300 truncate">
                    Steps: {selectedJob.steps.join(" → ")}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <CodeEditor
              label={`Converted (${targetFormat.toUpperCase()})`}
              value={convertedCode}
              readOnly
              minHeight="h-[465px]"
              className="border-0 rounded-none"
              downloadFilename={targetFilename}
            />
          )}
        </div>
      </div>

      {detectedFormat && detectedFormat !== sourceFormat && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-300">
          <span>
            This looks like a <strong className="uppercase">{detectedFormat}</strong> pipeline.
          </span>
          <button
            type="button"
            onClick={() => setSourceFormat(detectedFormat)}
            className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 font-medium cursor-pointer"
          >
            Switch source to {detectedFormat.toUpperCase()}
          </button>
        </div>
      )}

      {/* DevSecOps & Private Infra Bar */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-300 mr-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            DevSecOps Gates:
          </span>
          {SECURITY_GATE_CATALOG.map((g) => {
            const active = selectedGates.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGate(g.id)}
                className={cn(
                  "px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer",
                  active
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                )}
                title={`Inject ${g.label} (${g.phase})`}
              >
                {active ? "✓ " : "+ "}
                {g.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span>Runs/day:</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={runsPerDay}
              onChange={(e) => setRunsPerDay(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-xs font-mono text-zinc-200 focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={() => setPrivateInfra((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer shrink-0",
              privateInfra
                ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
            )}
            title="Target self-hosted / private VPC runners instead of public cloud agents"
          >
            <Server className="w-3.5 h-3.5" />
            {privateInfra ? "Private Infra Runners: ON" : "Runners: Public Cloud"}
          </button>
        </div>
      </div>

      {!ir.parseError && ir.jobs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 px-3.5 py-2 text-[11px] font-mono text-zinc-400">
          <span>
            Monthly CI Estimate ({runsPerDay} runs/day × 22d):{" "}
            <strong className="text-zinc-200">
              {finops.monthlyMin.toLocaleString()} min/mo
            </strong>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {finops.savedMin > 0 && (
              <span className="text-emerald-300">
                Parallelism saves {finops.savedMin}m/run
              </span>
            )}
            <span className={privateInfra ? "text-emerald-300" : "text-amber-300"}>
              Runner Fee: ${finops.monthlyUsd.toFixed(2)}/mo{" "}
              {privateInfra ? "(Self-Hosted)" : "(Public Linux @ $0.008/m)"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
