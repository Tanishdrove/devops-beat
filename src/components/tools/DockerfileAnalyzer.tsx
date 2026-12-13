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
} from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  analyzeDockerfile,
  autoFixDockerfile,
  suggestDockerignore,
  type Severity,
} from "@/lib/analyzers/dockerfile";
import { cn } from "@/lib/utils";
import { usePersistentState } from "@/lib/usePersistentState";
import { InlineCodeText } from "@/components/InlineCodeText";

const SAMPLES: Record<string, string> = {
  "Naive Node.js (Issues)": `FROM node:latest
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
ENV API_KEY=supersecret123
EXPOSE 3000
CMD ["npm", "start"]`,
  "Hardened Multi-Stage": `FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/ || exit 1
CMD ["npm", "start"]`,
};

export function DockerfileAnalyzer() {
  const [code, setCode] = usePersistentState(
    "dockerfile",
    SAMPLES["Naive Node.js (Issues)"]
  );
  const [focus, setFocus] = useState<{ line: number; tick: number } | null>(
    null
  );
  const [previousCode, setPreviousCode] = useState<string | null>(null);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [showDockerignore, setShowDockerignore] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const result = useMemo(() => analyzeDockerfile(code), [code]);
  const dockerignoreText = useMemo(() => suggestDockerignore(code), [code]);
  const counts = useMemo(() => {
    let critical = 0, warning = 0, info = 0;
    for (const f of result.findings) {
      if (f.severity === "critical") critical++;
      else if (f.severity === "warning") warning++;
      else info++;
    }
    return { critical, warning, info };
  }, [result.findings]);

  const filteredFindings = useMemo(() => {
    if (filter === "all") return result.findings;
    return result.findings.filter((f) => f.severity === filter);
  }, [result.findings, filter]);

  const gradeColor =
    result.grade === "A"
      ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
      : result.grade === "B"
      ? "text-lime-400 border-lime-500/30 bg-lime-500/10"
      : result.grade === "C"
      ? "text-amber-400 border-amber-500/30 bg-amber-500/10"
      : "text-rose-400 border-rose-500/30 bg-rose-500/10";

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Dockerfile Best-Practice Analyzer
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Instant client-side checks for layer caching, multi-stage builds, image bloat, and root security.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPreviousCode(code);
              setCode(autoFixDockerfile(code));
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 text-emerald-300 font-medium transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Auto-Fix Issues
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
                    `| ${f.severity.toUpperCase()} | L${f.line} | ${f.title} | ${f.suggestion} |`
                )
                .join("\n");
              const md = `### Dockerfile Analysis — Grade ${result.grade} (${result.score}/100)\n\n${
                result.findings.length === 0
                  ? "All checks passed."
                  : `| Severity | Line | Finding | Fix |\n|---|---|---|---|\n${rows}`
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
          <button
            type="button"
            onClick={() => setShowDockerignore((v) => !v)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            {showDockerignore ? "Hide .dockerignore" : ".dockerignore"}
          </button>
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

      {/* Split Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditor
          label="Dockerfile"
          value={code}
          onChange={setCode}
          placeholder="Paste or drop your Dockerfile here..."
          minHeight="h-[480px]"
          downloadFilename="Dockerfile"
          shareKey="dockerfile"
          focusLine={focus}
        />

        <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[522px]">
          {/* Score & Stats Header */}
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "px-2.5 h-11 rounded-xl border flex flex-col items-center justify-center font-bold shrink-0",
                  gradeColor
                )}
                title={`Security & best-practice score: ${result.score}/100`}
              >
                <span className="text-sm leading-none">Grade {result.grade}</span>
                <span className="text-[10px] font-mono opacity-85 mt-0.5">
                  {result.score}/100
                </span>
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-zinc-100">
                  {result.findings.length === 0
                    ? "All checks passed!"
                    : `${result.findings.length} recommendation${
                        result.findings.length > 1 ? "s" : ""
                      }`}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                  <span>Stages: {result.stats.stages}</span>
                  <span>•</span>
                  <span>
                    User: {result.stats.hasNonRootUser ? "Non-root" : "Root"}
                  </span>
                  <span>•</span>
                  <span>
                    Healthcheck: {result.stats.hasHealthcheck ? "Yes" : "No"}
                  </span>
                  {result.findings.length > 0 && (
                    <span className="inline-flex flex-wrap items-center gap-1 ml-1">
                      {counts.critical > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 font-medium">
                          {counts.critical} Critical
                        </span>
                      )}
                      {counts.warning > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-medium">
                          {counts.warning} Warning
                        </span>
                      )}
                      {counts.info > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 font-medium">
                          {counts.info} Info
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Filter Pills */}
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

          {/* Findings List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredFindings.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 gap-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                <p className="text-sm font-medium text-zinc-200">
                  No issues found in this view
                </p>
                <p className="text-xs text-zinc-500 max-w-xs">
                  Your Dockerfile follows layer-caching, minimal-bloat, and non-root best practices.
                </p>
              </div>
            ) : (
              filteredFindings.map((f, idx) => (
                <div
                  key={`${f.id}-${idx}`}
                  role="button"
                  tabIndex={0}
                  title="Click to jump to this line"
                  onClick={() =>
                    setFocus((p) => ({ line: f.line, tick: (p?.tick ?? 0) + 1 }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter")
                      setFocus((p) => ({
                        line: f.line,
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
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300">
                        L{f.line}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-zinc-800 text-zinc-400">
                        {f.category}
                      </span>
                    </div>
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

      {showDockerignore && (
        <CodeEditor
          label="Recommended .dockerignore"
          value={dockerignoreText}
          readOnly
          minHeight="h-[170px]"
          downloadFilename=".dockerignore"
        />
      )}
    </div>
  );
}
