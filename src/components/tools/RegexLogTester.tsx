"use client";

import React, { useMemo, useState } from "react";
import { Regex, CheckCircle2, XCircle, Copy, Check } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import { REGEX_PRESETS, runDevopsRegex } from "@/lib/tools/regexLog";

export function RegexLogTester() {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState(REGEX_PRESETS[0].flags);
  const [sampleLog, setSampleLog] = useState(REGEX_PRESETS[0].sampleLog);
  const [copiedGrep, setCopiedGrep] = useState(false);

  const result = useMemo(
    () => runDevopsRegex(pattern, flags, sampleLog),
    [pattern, flags, sampleLog]
  );

  const highlightedNodes = useMemo(() => {
    if (!result.valid || result.matches.length === 0) {
      return sampleLog;
    }
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    result.matches.forEach((m, i) => {
      if (m.index > cursor) {
        parts.push(sampleLog.slice(cursor, m.index));
      }
      parts.push(
        <mark
          key={i}
          className="bg-emerald-500/25 text-emerald-200 rounded px-0.5"
        >
          {m.match}
        </mark>
      );
      cursor = m.index + m.match.length;
    });
    if (cursor < sampleLog.length) {
      parts.push(sampleLog.slice(cursor));
    }
    return parts;
  }, [result, sampleLog]);

  const handleCopyGrep = async () => {
    const cmd = `grep -E '${pattern.replace(/'/g, "'\\''")}' /var/log/nginx/access.log`;
    await navigator.clipboard.writeText(cmd);
    setCopiedGrep(true);
    setTimeout(() => setCopiedGrep(false), 1800);
  };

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

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-3 overflow-y-auto h-[422px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-300">
              Highlighted Logs &amp; Extracts ({result.matches.length})
            </span>
            <button
              type="button"
              onClick={handleCopyGrep}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
              title="Copy grep -E command"
            >
              {copiedGrep ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied grep</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy grep -E</span>
                </>
              )}
            </button>
          </div>

          <pre className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-300 overflow-x-auto whitespace-pre-wrap">
            {highlightedNodes}
          </pre>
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
