"use client";

import React, { useMemo, useState } from "react";
import { usePersistentState } from "@/lib/usePersistentState";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  GitCompare,
  Info,
  ShieldAlert,
} from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import {
  analyzeTerraformPlan,
  type TfAction,
} from "@/lib/analyzers/terraformPlan";
import { cn } from "@/lib/utils";

const SAMPLES: Record<string, string> = {
  "Drift + Replace (Critical)": `Note: Objects have changed outside of Terraform

Terraform detected the following changes made outside of Terraform since the last "terraform apply":

  # aws_security_group.api has changed
  ~ resource "aws_security_group" "api" {
      ~ ingress = [
          + { from_port = 22, to_port = 22, cidr_blocks = ["0.0.0.0/0"] }
        ]
    }

Terraform will perform the following actions:

  # aws_db_instance.prod must be replaced
-/+ resource "aws_db_instance" "prod" {
      ~ engine_version = "14.9" -> "16.2" # forces replacement
      ~ instance_class = "db.t3.medium" -> "db.t3.large"
    }

  # aws_s3_bucket.logs will be created
  + resource "aws_s3_bucket" "logs" {
      + bucket = "prod-audit-logs-123"
    }

Plan: 1 to add, 0 to change, 1 to destroy.`,
  "Safe Addition": `Terraform will perform the following actions:

  # aws_s3_bucket.assets will be created
  + resource "aws_s3_bucket" "assets" {
      + bucket = "app-static-assets-prod"
      + acl    = "private"
    }

  # aws_cloudfront_distribution.cdn will be updated in-place
  ~ resource "aws_cloudfront_distribution" "cdn" {
      ~ price_class = "PriceClass_100" -> "PriceClass_200"
    }

Plan: 1 to add, 1 to change, 0 to destroy.`,
};

export function TerraformPlanAnalyzer() {
  const [planText, setPlanText] = usePersistentState(
    "tfplan",
    SAMPLES["Drift + Replace (Critical)"]
  );
  const [filter, setFilter] = useState<"all" | TfAction>("all");
  const [copiedSummary, setCopiedSummary] = useState(false);

  const summary = useMemo(() => analyzeTerraformPlan(planText), [planText]);

  const handleCopyPrSummary = async () => {
    const lines = [
      `### Terraform Plan Summary (${summary.riskLevel.toUpperCase()})`,
      `- **Create:** ${summary.create} | **Update:** ${summary.update} | **Drift:** ${summary.drift} | **Replace:** ${summary.replace} | **Destroy:** ${summary.destroy}`,
      "",
      ...summary.resources.map(
        (r) => `- \`${r.action.toUpperCase()}\` \`${r.address}\`${r.forcesReplacement ? " *(forces replacement)*" : ""}`
      ),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 1800);
  };

  const filtered = useMemo(() => {
    if (filter === "all") return summary.resources;
    return summary.resources.filter((r) => r.action === filter);
  }, [summary.resources, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Terraform Plan &amp; Drift Analyzer
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Paste <code className="text-emerald-400">terraform plan</code> output to spot out-of-band drift, forced replacements, and destructive changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-500">Sample:</span>
          {Object.keys(SAMPLES).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setPlanText(SAMPLES[name])}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CodeEditor
          label="terraform plan output"
          value={planText}
          onChange={setPlanText}
          placeholder="Paste raw terraform plan output (ANSI colors are stripped automatically)..."
          minHeight="h-[480px]"
          shareKey="tfplan"
        />

        <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[522px]">
          <div className="p-4 border-b border-zinc-800 bg-zinc-900/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {summary.riskLevel === "critical" ? (
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                ) : summary.riskLevel === "warning" ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                )}
                <span className="text-sm font-semibold text-zinc-100">
                  {summary.riskLevel === "critical"
                    ? "High Risk: Destroy / Replace Detected"
                    : summary.drift > 0
                    ? "Out-of-Band Drift Detected"
                    : summary.resources.length === 0
                    ? "No Changes Parsed"
                    : "Safe Plan (No Destructive Changes)"}
                </span>
              </div>
              {summary.resources.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyPrSummary}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                  title="Copy Markdown summary for PR or Slack"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copied PR Summary</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy PR Summary</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                +{summary.create} create
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
                ~{summary.update} update
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                {summary.drift} drift
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300">
                -/+{summary.replace} replace • -{summary.destroy} destroy
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "drift", label: "Drift" },
                  { id: "replace", label: "Replace" },
                  { id: "destroy", label: "Destroy" },
                  { id: "update", label: "Update" },
                  { id: "create", label: "Create" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer",
                    filter === tab.id
                      ? "bg-zinc-700 text-white"
                      : "text-zinc-400 hover:bg-zinc-800"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filtered.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 gap-2">
                <GitCompare className="w-8 h-8 text-zinc-500" />
                <p className="text-xs text-zinc-500">
                  No matching resources in this view.
                </p>
              </div>
            ) : (
              filtered.map((r, i) => (
                <div
                  key={`${r.address}-${i}`}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {r.risk === "critical" ? (
                        <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                      ) : r.risk === "warning" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : (
                        <Info className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                      <span className="font-mono text-xs font-semibold text-zinc-100 truncate">
                        {r.address}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0",
                        r.action === "replace" || r.action === "destroy"
                          ? "bg-rose-500/15 text-rose-300"
                          : r.action === "drift"
                          ? "bg-amber-500/15 text-amber-300"
                          : r.action === "update"
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      )}
                    >
                      {r.action}
                    </span>
                  </div>

                  {r.changes.length > 0 && (
                    <pre className="rounded-md bg-zinc-900/90 border border-zinc-800/80 p-2.5 text-[11px] font-mono text-zinc-300 overflow-x-auto whitespace-pre">
                      {r.changes.join("\n")}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
