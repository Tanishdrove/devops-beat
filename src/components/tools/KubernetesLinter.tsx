"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  autoFixKubernetesManifest,
  lintKubernetesManifest,
  type PssProfile,
} from "@/lib/analyzers/kubernetes";
import type { Severity } from "@/lib/analyzers/dockerfile";
import { cn } from "@/lib/utils";
import { usePersistentState } from "@/lib/usePersistentState";
import { InlineCodeText } from "@/components/InlineCodeText";

function findResourceLine(code: string, resource: string): number {
  const name = resource.split("/").pop() ?? "";
  if (!name) return 1;
  const lines = code.split("\n");
  const re = new RegExp(
    `^\\s*name:\\s*["']?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']?\\s*$`
  );
  const idx = lines.findIndex((l) => re.test(l));
  return idx >= 0 ? idx + 1 : 1;
}

const SAMPLES: Record<string, string> = {
  "Insecure Deployment": `apiVersion: apps/v1beta1
kind: Deployment
metadata:
  name: web-api
spec:
  replicas: 1
  template:
    spec:
      containers:
        - name: api
          image: myorg/web-api:latest
          ports:
            - containerPort: 8080`,
  "Helm Template": `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "app.fullname" . }}
spec:
  replicas: {{ .Values.replicaCount }}
  template:
    spec:
      securityContext:
        runAsNonRoot: true
      containers:
        - name: {{ .Chart.Name }}
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
          resources:
            requests:
              cpu: 100m
              memory: 128Mi
            limits:
              memory: 256Mi
          livenessProbe:
            httpGet:
              path: /healthz
              port: 8080
          readinessProbe:
            httpGet:
              path: /ready
              port: 8080`,
};

export function KubernetesLinter() {
  const [code, setCode] = usePersistentState(
    "k8s",
    SAMPLES["Insecure Deployment"]
  );
  const [focus, setFocus] = useState<{ line: number; tick: number } | null>(
    null
  );
  const [previousCode, setPreviousCode] = useState<string | null>(null);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [profile, setProfile] = useState<PssProfile>("restricted");
  const [copiedReport, setCopiedReport] = useState(false);

  const result = useMemo(
    () => lintKubernetesManifest(code, profile),
    [code, profile]
  );

  const gradeColor =
    result.grade === "A"
      ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
      : result.grade === "B"
      ? "text-lime-400 border-lime-500/30 bg-lime-500/10"
      : result.grade === "C"
      ? "text-amber-400 border-amber-500/30 bg-amber-500/10"
      : "text-rose-400 border-rose-500/30 bg-rose-500/10";

  const filteredFindings = useMemo(() => {
    if (filter === "all") return result.findings;
    return result.findings.filter((f) => f.severity === filter);
  }, [result.findings, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Kubernetes &amp; Helm Manifest Linter
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Flags missing resource limits, root containers, :latest tags, probes, typos, and deprecated API versions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPreviousCode(code);
              setCode(autoFixKubernetesManifest(code));
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 text-emerald-300 font-medium transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Apply Hardened Patch
          </button>
          {previousCode !== null && (
            <button
              type="button"
              onClick={() => {
                setCode(previousCode);
                setPreviousCode(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              const rows = result.findings
                .map(
                  (f) =>
                    `| ${f.severity.toUpperCase()} | ${f.resource} | ${f.title} | ${f.suggestion} |`
                )
                .join("\n");
              const md = `### Kubernetes Manifest Lint — Grade ${result.grade} (${result.score}/100)\n\n${
                result.findings.length === 0
                  ? "All checks passed."
                  : `| Severity | Resource | Finding | Fix |\n|---|---|---|---|\n${rows}`
              }`;
              await navigator.clipboard.writeText(md);
              setCopiedReport(true);
              setTimeout(() => setCopiedReport(false), 1800);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            {copiedReport ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied .md</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Report (.md)</span>
              </>
            )}
          </button>
          <select
            aria-label="Pod Security Standard profile"
            value={profile}
            onChange={(e) => setProfile(e.target.value as PssProfile)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 focus:outline-none"
          >
            <option value="restricted">Profile: Restricted</option>
            <option value="baseline">Profile: Baseline</option>
          </select>
          <span className="text-xs text-zinc-500">Sample:</span>
          {Object.keys(SAMPLES).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCode(SAMPLES[name])}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditor
          label="manifest.yaml"
          value={code}
          onChange={setCode}
          placeholder="Paste or drop Kubernetes YAML / Helm template..."
          minHeight="h-[480px]"
          downloadFilename="manifest.yaml"
          shareKey="k8s"
          focusLine={focus}
        />

        <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[522px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!result.parseError && (
                <div
                  className={cn(
                    "px-2.5 h-11 rounded-xl border flex flex-col items-center justify-center font-bold shrink-0",
                    gradeColor
                  )}
                  title={`Manifest score: ${result.score}/100`}
                >
                  <span className="text-sm leading-none">Grade {result.grade}</span>
                  <span className="text-[10px] font-mono opacity-85 mt-0.5">
                    {result.score}/100
                  </span>
                </div>
              )}
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-zinc-100">
                    {result.parseError
                      ? "YAML Parse Error"
                      : `${result.findings.length} finding${
                          result.findings.length !== 1 ? "s" : ""
                        }`}
                  </span>
                  {result.isHelmTemplate && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-sky-500/15 text-sky-300 border border-sky-500/25">
                      Helm Detected
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.resources.map((r, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300"
                    >
                      {r.kind}/{r.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {(["all", "critical", "warning", "info"] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setFilter(sev)}
                  className={cn(
                    "px-2 py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer",
                    filter === sev
                      ? "bg-zinc-700 text-white"
                      : "text-zinc-400 hover:bg-zinc-800"
                  )}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {result.parseError ? (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-2.5 text-rose-200 text-xs">
                <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold mb-1">Invalid YAML</div>
                  <pre className="whitespace-pre-wrap font-mono text-[11px] text-rose-300">
                    {result.parseError}
                  </pre>
                </div>
              </div>
            ) : filteredFindings.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                <p className="text-sm font-medium text-zinc-200">
                  Manifest looks solid!
                </p>
                <p className="text-xs text-zinc-500 max-w-xs">
                  No security, resource, probe, or deprecation issues detected.
                </p>
              </div>
            ) : (
              filteredFindings.map((f, idx) => (
                <div
                  key={`${f.id}-${idx}`}
                  role="button"
                  tabIndex={0}
                  title="Click to jump to this resource"
                  onClick={() =>
                    setFocus((p) => ({
                      line: findResourceLine(code, f.resource),
                      tick: (p?.tick ?? 0) + 1,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      setFocus((p) => ({
                        line: findResourceLine(code, f.resource),
                        tick: (p?.tick ?? 0) + 1,
                      }));
                  }}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-2 cursor-pointer hover:border-emerald-500/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {f.severity === "critical" ? (
                        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : f.severity === "warning" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-sky-400 shrink-0" />
                      )}
                      <span className="text-xs font-semibold text-zinc-100">
                        {f.title}
                      </span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300 shrink-0">
                      {f.resource}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    <InlineCodeText text={f.description} />
                  </p>
                  <div className="flex items-start gap-1.5 rounded-md bg-emerald-500/5 border border-emerald-500/15 px-2.5 py-2 text-[11px] text-emerald-300">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <InlineCodeText text={f.suggestion} />
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
