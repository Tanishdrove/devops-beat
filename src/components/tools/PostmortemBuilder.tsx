"use client";

import React, { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  generatePostmortemMarkdown,
  type PostmortemInput,
} from "@/lib/tools/postmortem";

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

export function PostmortemBuilder() {
  const [data, setData] = useState<PostmortemInput>(SAMPLE_INCIDENT);
  const markdown = useMemo(() => generatePostmortemMarkdown(data), [data]);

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

        {/* Right: Markdown Output */}
        <CodeEditor
          label="postmortem.md"
          value={markdown}
          readOnly
          minHeight="h-[480px]"
          downloadFilename="postmortem.md"
        />
      </div>
    </div>
  );
}
