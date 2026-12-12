"use client";

import React, { useMemo, useState } from "react";
import { Regex, CheckCircle2, XCircle } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import { REGEX_PRESETS, runDevopsRegex } from "@/lib/tools/regexLog";

export function RegexLogTester() {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState(REGEX_PRESETS[0].flags);
  const [sampleLog, setSampleLog] = useState(REGEX_PRESETS[0].sampleLog);

  const result = useMemo(
    () => runDevopsRegex(pattern, flags, sampleLog),
    [pattern, flags, sampleLog]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            DevOps Log &amp; Regex Tester
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Test regexes &amp; named capture groups against Nginx, Kubernetes, and server logs 100% locally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {REGEX_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setPattern(p.pattern);
                setFlags(p.flags);
                setSampleLog(p.sampleLog);
              }}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 flex flex-wrap items-center gap-2">
        <Regex className="w-4 h-4 text-emerald-400 shrink-0" />
        <input
          type="text"
          value={pattern}
          onChange={(e) => setPattern(e.target.value)}
          placeholder="Regex pattern..."
          className="flex-1 min-w-[200px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-xs text-zinc-100"
        />
        <input
          type="text"
          value={flags}
          onChange={(e) => setFlags(e.target.value)}
          placeholder="flags"
          className="w-20 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 font-mono text-xs text-zinc-200"
        />
        {result.valid ? (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4" />
            {result.matches.length} match(es)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-rose-400">
            <XCircle className="w-4 h-4" />
            {result.error}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditor
          label="Sample Server / K8s Logs"
          value={sampleLog}
          onChange={setSampleLog}
          minHeight="h-[380px]"
        />

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-2.5 overflow-y-auto h-[422px]">
          <div className="text-xs font-semibold text-zinc-300">
            Matched Extracts ({result.matches.length})
          </div>
          {result.matches.length === 0 ? (
            <p className="text-xs text-zinc-500">No matches found.</p>
          ) : (
            result.matches.map((m, i) => (
              <div
                key={i}
                className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-2.5 space-y-1 text-xs font-mono"
              >
                <div className="flex justify-between text-zinc-400 text-[10px]">
                  <span>Match #{i + 1}</span>
                  <span>pos {m.index}</span>
                </div>
                <div className="text-emerald-300 break-all">{m.match}</div>
                {m.groups && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {Object.entries(m.groups).map(([k, v]) => (
                      <span
                        key={k}
                        className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-sky-300"
                      >
                        {k}={v}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
