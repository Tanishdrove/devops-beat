"use client";

import React, { useMemo } from "react";
import { usePersistentState } from "@/lib/usePersistentState";
import { CalendarClock, CheckCircle2, XCircle } from "lucide-react";
import { analyzeCron } from "@/lib/tools/cron";
import { CodeEditor } from "@/components/CodeEditor";

const PRESETS = [
  { label: "Every 5 min", expr: "*/5 * * * *" },
  { label: "Hourly", expr: "0 * * * *" },
  { label: "Daily 02:00", expr: "0 2 * * *" },
  { label: "Weekdays 09:00", expr: "0 9 * * 1-5" },
  { label: "Monthly 1st", expr: "0 0 1 * *" },
];

function formatRelative(target: Date): string {
  const diffMin = Math.max(1, Math.round((target.getTime() - Date.now()) / 60_000));
  if (diffMin < 60) return `in ${diffMin}m`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  if (h < 24) return m > 0 ? `in ${h}h ${m}m` : `in ${h}h`;
  const d = Math.floor(h / 24);
  return `in ${d}d ${h % 24}h`;
}

export function CronDebugger() {
  const [expr, setExpr] = usePersistentState("cron", "*/15 * * * 1-5");

  const analysis = useMemo(() => analyzeCron(expr, 10), [expr]);

  const systemdUnit = analysis.valid
    ? `[Unit]
Description=Scheduled DevOps Job

[Timer]
OnCalendar=${analysis.systemdOnCalendar}
Persistent=true

[Install]
WantedBy=timers.target`
    : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Cron &amp; systemd Timer Debugger
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Validate 5-field cron expressions, preview the next 10 UTC &amp; local runs, and convert to systemd{" "}
            <code className="text-emerald-400">OnCalendar</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setExpr(p.expr)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expression Input Card */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 flex-1">
            <CalendarClock className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              aria-label="Cron expression"
              placeholder="*/5 * * * *"
              className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            {analysis.valid ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                {analysis.description}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-rose-400">
                <XCircle className="w-4 h-4" />
                {analysis.error}
              </span>
            )}
          </div>
        </div>
        <div className="text-[11px] text-zinc-500 font-mono">
          Format: minute (0-59) &nbsp; hour (0-23) &nbsp; day-of-month (1-31) &nbsp; month (1-12) &nbsp; day-of-week (0-6, Sun=0)
        </div>
      </div>

      {/* Results Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/80 text-xs font-medium text-zinc-300">
            Next 10 Scheduled Executions
          </div>
          <div className="divide-y divide-zinc-800/70">
            {analysis.valid && analysis.nextRuns.length > 0 ? (
              analysis.nextRuns.map((dt, idx) => (
                <div
                  key={idx}
                  className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs font-mono"
                >
                  <span className="text-zinc-400">
                    #{idx + 1} &nbsp;
                    <span className="text-zinc-100">
                      {dt.toISOString().replace("T", " ").slice(0, 19)} UTC
                    </span>
                  </span>
                  <span className="text-emerald-300 text-[11px]">
                    Local: {dt.toLocaleString()} ({formatRelative(dt)})
                  </span>
                </div>
              ))
            ) : (
              <div className="p-6 text-xs text-zinc-500 text-center">
                Enter a valid cron expression to preview run times.
              </div>
            )}
          </div>
        </div>

        <CodeEditor
          label="systemd .timer Unit"
          value={systemdUnit}
          readOnly
          minHeight="h-[340px]"
          downloadFilename="job.timer"
        />
      </div>
    </div>
  );
}
