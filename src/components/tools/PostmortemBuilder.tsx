"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Code2, Copy, Eye, Plus, Trash2 } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  generatePostmortemMarkdown,
  type PostmortemInput,
} from "@/lib/tools/postmortem";
import { cn } from "@/lib/utils";

const SAMPLE_INCIDENT: PostmortemInput = {
  title: "Production API 502 Bad Gateway Outage",
  severity: "SEV-1",
  status: "Resolved",
  duration: "24 minutes",
  impact:
    "~18% of checkout API requests returned HTTP 502 between 14:12 and 14:36 UTC.",
  rootCause:
    "A Kubernetes Deployment rollout lacked readinessProbe and exhausted DB connection pool limits.",
  whys: [
    "Pods received traffic before warming up DB pools.",
    "Deployment manifest omitted readinessProbe.",
    "CI pipeline did not enforce K8s manifest linting.",
  ],
  timeline: [
    { time: "14:12", event: "Alertmanager fired High5xxRate on api-prod" },
    { time: "14:18", event: "On-call identified failing rollout & initiated kubectl rollout undo" },
    { time: "14:36", event: "Error rate returned to <0.1%; incident mitigated" },
  ],
  actionItems: [
    { owner: "@platform-team", task: "Add readinessProbe & PDB to api-prod chart", priority: "P0" },
    { owner: "@devops", task: "Enforce K8s Restricted PSS lint check in CI", priority: "P1" },
  ],
};

const DRAFT_KEY = "devops-beat-postmortem-draft";

export function PostmortemBuilder() {
  const [data, setData] = useState<PostmortemInput>(SAMPLE_INCIDENT);
  const [rightTab, setRightTab] = useState<"preview" | "markdown">("preview");
  const [copiedSlack, setCopiedSlack] = useState(false);
  const markdown = useMemo(() => generatePostmortemMarkdown(data), [data]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PostmortemInput;
        if (parsed && typeof parsed.title === "string") {
          requestAnimationFrame(() => setData(parsed));
        }
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const handleCopySlack = async () => {
    const slack = [
      `*[${data.severity} — ${data.status}]* ${data.title}`,
      `*Duration:* ${data.duration || "TBD"}`,
      `*Impact:* ${data.impact}`,
      `*Root Cause:* ${data.rootCause}`,
    ].join("\n");
    await navigator.clipboard.writeText(slack);
    setCopiedSlack(true);
    setTimeout(() => setCopiedSlack(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            SRE Incident Postmortem Builder
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Create structured blameless postmortems with 5 Whys, UTC timeline, and action items—export cleanly to Markdown.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setData(SAMPLE_INCIDENT)}
          className="self-start sm:self-auto px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
        >
          Reset Sample
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Guided Form */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4 overflow-y-auto h-[522px]">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-zinc-300">
              Incident Title
            </label>
            <input
              type="text"
              value={data.title}
              onChange={(e) => setData({ ...data, title: e.target.value })}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              aria-label="Severity"
              value={data.severity}
              onChange={(e) =>
                setData({
                  ...data,
                  severity: e.target.value as PostmortemInput["severity"],
                })
              }
              className="px-2.5 py-2 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200"
            >
              <option value="SEV-1">SEV-1</option>
              <option value="SEV-2">SEV-2</option>
              <option value="SEV-3">SEV-3</option>
            </select>
            <select
              aria-label="Status"
              value={data.status}
              onChange={(e) =>
                setData({
                  ...data,
                  status: e.target.value as PostmortemInput["status"],
                })
              }
              className="px-2.5 py-2 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200"
            >
              <option value="Investigating">Investigating</option>
              <option value="Mitigated">Mitigated</option>
              <option value="Resolved">Resolved</option>
            </select>
            <input
              type="text"
              value={data.duration}
              onChange={(e) => setData({ ...data, duration: e.target.value })}
              placeholder="Duration (e.g. 24m)"
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-xs text-zinc-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">
              Impact Summary
            </label>
            <textarea
              rows={2}
              value={data.impact}
              onChange={(e) => setData({ ...data, impact: e.target.value })}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">
              Root Cause
            </label>
            <textarea
              rows={2}
              value={data.rootCause}
              onChange={(e) => setData({ ...data, rootCause: e.target.value })}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 focus:outline-none"
            />
          </div>

          {/* 5 Whys */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                5 Whys Analysis
              </span>
              <button
                type="button"
                onClick={() =>
                  setData({ ...data, whys: [...data.whys, ""] })
                }
                className="inline-flex items-center gap-1 text-[11px] text-emerald-300 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Why
              </button>
            </div>
            {data.whys.map((w, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono text-zinc-500 w-5">
                  {idx + 1}.
                </span>
                <input
                  type="text"
                  value={w}
                  onChange={(e) => {
                    const next = [...data.whys];
                    next[idx] = e.target.value;
                    setData({ ...data, whys: next });
                  }}
                  placeholder="Why did this happen..."
                  className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      ...data,
                      whys: data.whys.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Timeline */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                Timeline (UTC)
              </span>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    timeline: [...data.timeline, { time: "14:40", event: "" }],
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-emerald-300 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Event
              </button>
            </div>
            {data.timeline.map((row, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={row.time}
                  onChange={(e) => {
                    const next = [...data.timeline];
                    next[idx] = { ...row, time: e.target.value };
                    setData({ ...data, timeline: next });
                  }}
                  className="w-20 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 font-mono text-xs text-zinc-200"
                />
                <input
                  type="text"
                  value={row.event}
                  onChange={(e) => {
                    const next = [...data.timeline];
                    next[idx] = { ...row, event: e.target.value };
                    setData({ ...data, timeline: next });
                  }}
                  placeholder="What happened..."
                  className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      ...data,
                      timeline: data.timeline.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Action Items */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                Action Items
              </span>
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    actionItems: [
                      ...data.actionItems,
                      { owner: "@team", task: "", priority: "P1" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-emerald-300 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Action
              </button>
            </div>
            {data.actionItems.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <select
                  value={item.priority}
                  onChange={(e) => {
                    const next = [...data.actionItems];
                    next[idx] = {
                      ...item,
                      priority: e.target.value as "P0" | "P1" | "P2",
                    };
                    setData({ ...data, actionItems: next });
                  }}
                  className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200"
                >
                  <option value="P0">P0</option>
                  <option value="P1">P1</option>
                  <option value="P2">P2</option>
                </select>
                <input
                  type="text"
                  value={item.task}
                  onChange={(e) => {
                    const next = [...data.actionItems];
                    next[idx] = { ...item, task: e.target.value };
                    setData({ ...data, actionItems: next });
                  }}
                  placeholder="Follow-up task..."
                  className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200"
                />
                <input
                  type="text"
                  value={item.owner}
                  onChange={(e) => {
                    const next = [...data.actionItems];
                    next[idx] = { ...item, owner: e.target.value };
                    setData({ ...data, actionItems: next });
                  }}
                  placeholder="@owner"
                  className="w-24 rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-xs text-zinc-200"
                />
                <button
                  type="button"
                  onClick={() =>
                    setData({
                      ...data,
                      actionItems: data.actionItems.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1 text-zinc-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Rendered Preview & Markdown Output */}
        <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[522px]">
          <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 flex items-center justify-between">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800">
              <button
                type="button"
                onClick={() => setRightTab("preview")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                  rightTab === "preview"
                    ? "bg-zinc-800 text-emerald-300"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <Eye className="w-3.5 h-3.5" />
                Preview
              </button>
              <button
                type="button"
                onClick={() => setRightTab("markdown")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                  rightTab === "markdown"
                    ? "bg-zinc-800 text-sky-300"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <Code2 className="w-3.5 h-3.5" />
                Markdown
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopySlack}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
              title="Copy concise 4-line summary for #incidents"
            >
              {copiedSlack ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied Slack Update</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Slack Update</span>
                </>
              )}
            </button>
          </div>

          {rightTab === "markdown" ? (
            <CodeEditor
              label="postmortem.md"
              value={markdown}
              readOnly
              minHeight="h-[465px]"
              className="border-0 rounded-none"
              downloadFilename="postmortem.md"
            />
          ) : (
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
              <div className="space-y-2 border-b border-zinc-800 pb-4">
                <h2 className="text-lg font-bold text-zinc-100">
                  {data.title || "Untitled Incident"}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded font-mono font-semibold",
                      data.severity === "SEV-1"
                        ? "bg-rose-500/15 text-rose-300"
                        : data.severity === "SEV-2"
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-sky-500/15 text-sky-300"
                    )}
                  >
                    {data.severity}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono">
                    {data.status}
                  </span>
                  <span className="text-zinc-400 font-mono">
                    Duration: {data.duration || "TBD"}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  1. Impact Summary
                </h3>
                <p className="text-xs text-zinc-200 leading-relaxed">
                  {data.impact || "Describe customer/service impact."}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  2. Root Cause
                </h3>
                <p className="text-xs text-zinc-200 leading-relaxed">
                  {data.rootCause || "Describe the underlying root cause."}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  3. 5 Whys Analysis
                </h3>
                <ol className="list-decimal list-inside space-y-1 text-xs text-zinc-200">
                  {data.whys.filter((w) => w.trim()).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ol>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  4. Incident Timeline (UTC)
                </h3>
                <div className="rounded-lg border border-zinc-800 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-950/70 text-zinc-400 border-b border-zinc-800">
                      <tr>
                        <th className="px-3 py-1.5 font-mono w-20">Time</th>
                        <th className="px-3 py-1.5">Event</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {data.timeline.map((t, i) => (
                        <tr key={i}>
                          <td className="px-3 py-1.5 font-mono text-emerald-300">
                            {t.time}
                          </td>
                          <td className="px-3 py-1.5 text-zinc-200">{t.event}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  5. Action Items
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {data.actionItems.map((a, i) => (
                    <li key={i} className="flex items-center gap-2 text-zinc-200">
                      <span className="px-1.5 py-0.5 rounded bg-zinc-800 font-mono text-[10px] text-amber-300">
                        {a.priority}
                      </span>
                      <span>{a.task}</span>
                      <span className="text-zinc-400 text-[11px]">
                        ({a.owner})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
