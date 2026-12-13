"use client";

import React, { useMemo, useState } from "react";
import { usePersistentState } from "@/lib/usePersistentState";
import * as yaml from "js-yaml";
import { AlertTriangle, CheckCircle2, ShieldAlert, Sparkles, Wand2 } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import { analyzeIamOrRbac } from "@/lib/analyzers/iamRbac";
import { cn } from "@/lib/utils";

const SAMPLES: Record<string, string> = {
  "AWS IAM (Overly Broad)": `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DeployerAccess",
      "Effect": "Allow",
      "Action": ["s3:*", "iam:PassRole"],
      "Resource": "*"
    }
  ]
}`,
  "K8s ClusterRole": `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: app-reader
rules:
  - apiGroups: [""]
    resources: ["pods", "secrets"]
    verbs: ["get", "list", "*"]`,
};

export function IamRbacAnalyzer() {
  const [code, setCode] = usePersistentState(
    "iam",
    SAMPLES["AWS IAM (Overly Broad)"]
  );
  const [filter, setFilter] = useState<"all" | "critical" | "warning">("all");
  const result = useMemo(() => analyzeIamOrRbac(code), [code]);

  const filteredFindings = useMemo(() => {
    if (filter === "all") return result.findings;
    return result.findings.filter((f) => f.severity === filter);
  }, [result.findings, filter]);

  const handleFormat = () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    try {
      if (trimmed.startsWith("{")) {
        setCode(JSON.stringify(JSON.parse(trimmed), null, 2));
      } else {
        setCode(yaml.dump(yaml.load(trimmed), { lineWidth: 100 }));
      }
    } catch {
      // ignore if invalid syntax
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            AWS IAM &amp; K8s RBAC Least-Privilege Analyzer
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Paste an AWS IAM JSON policy or Kubernetes Role/ClusterRole YAML to flag wildcards and privilege escalation risks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleFormat}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            title="Pretty-format JSON or YAML"
          >
            <Wand2 className="w-3.5 h-3.5 text-emerald-400" />
            Format
          </button>
          <span className="text-xs text-zinc-500">Sample:</span>
          {Object.keys(SAMPLES).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setCode(SAMPLES[name])}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditor
          label="IAM Policy (JSON) or K8s RBAC (YAML)"
          value={code}
          onChange={setCode}
          minHeight="h-[440px]"
          shareKey="iam"
        />

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-4 overflow-y-auto h-[482px]">
          {result.parseError ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 font-mono">
              Parse error: {result.parseError}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wide">
                  {result.kind === "aws-iam"
                    ? "AWS IAM Policy"
                    : result.kind === "k8s-rbac"
                    ? "Kubernetes RBAC"
                    : "Policy"}
                </span>
                <div className="flex items-center gap-1">
                  {(["all", "critical", "warning"] as const).map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setFilter(sev)}
                      className={cn(
                        "px-2 py-0.5 rounded text-[11px] font-medium capitalize cursor-pointer",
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

              {filteredFindings.length === 0 ? (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-4 flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>No wildcard or privilege-escalation issues detected.</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredFindings.map((f, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 space-y-1.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-100">
                        {f.severity === "critical" ? (
                          <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                        <span>{f.title}</span>
                      </div>
                      <p className="text-xs text-zinc-400">{f.description}</p>
                      <div className="flex items-start gap-1.5 text-[11px] text-emerald-300 bg-emerald-500/5 border border-emerald-500/15 rounded px-2 py-1.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{f.suggestion}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.permissions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-zinc-300">
                    Parsed Permissions
                  </div>
                  <div className="rounded-lg border border-zinc-800 overflow-hidden">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
                        <tr>
                          <th className="px-2.5 py-1.5">Rule</th>
                          <th className="px-2.5 py-1.5">Actions/Verbs</th>
                          <th className="px-2.5 py-1.5">Resources</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/70">
                        {result.permissions.map((p, i) => (
                          <tr key={i}>
                            <td className="px-2.5 py-1.5 text-zinc-300">{p.subject}</td>
                            <td className="px-2.5 py-1.5 text-amber-300">{p.actions}</td>
                            <td className="px-2.5 py-1.5 text-sky-300">{p.resources}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
