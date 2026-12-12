"use client";

import React, { useMemo, useState } from "react";
import { Network, AlertCircle } from "lucide-react";
import { planVpcSubnets, type CloudProvider } from "@/lib/tools/cidr";
import { CodeEditor } from "@/components/CodeEditor";
import { cn } from "@/lib/utils";

export function CidrPlanner() {
  const [vpcCidr, setVpcCidr] = useState("10.0.0.0/16");
  const [cloud, setCloud] = useState<CloudProvider>("aws");
  const [azCount, setAzCount] = useState<2 | 3>(3);
  const [offset, setOffset] = useState(4);

  const plan = useMemo(
    () => planVpcSubnets(vpcCidr, azCount, offset, cloud),
    [vpcCidr, azCount, offset, cloud]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">
            VPC CIDR &amp; Subnet Planner
          </h1>
          <p className="text-xs text-zinc-400">
            Carve Public, Private, and Database subnets across Availability Zones and export Terraform{" "}
            <code className="text-emerald-400">locals</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["10.0.0.0/16", "172.16.0.0/16", "192.168.0.0/20"].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setVpcCidr(preset)}
              className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Cloud provider"
            value={cloud}
            onChange={(e) => setCloud(e.target.value as CloudProvider)}
            className="px-2.5 py-2 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none"
          >
            <option value="aws">Cloud: AWS (AZ-scoped)</option>
            <option value="azure">Cloud: Azure (Regional VNet)</option>
            <option value="gcp">Cloud: GCP (Regional VPC)</option>
          </select>

          <div className="flex items-center gap-2 flex-1 min-w-[180px]">
            <Network className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={vpcCidr}
              onChange={(e) => setVpcCidr(e.target.value)}
              aria-label="VPC CIDR"
              placeholder="10.0.0.0/16"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
            />
          </div>

          {cloud === "aws" && (
            <select
              aria-label="Availability Zones"
              value={azCount}
              onChange={(e) => setAzCount(Number(e.target.value) as 2 | 3)}
              className="px-2.5 py-2 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none"
            >
              <option value={2}>2 Availability Zones</option>
              <option value={3}>3 Availability Zones</option>
            </select>
          )}

          <select
            aria-label="Subnet bit offset"
            value={offset}
            onChange={(e) => setOffset(Number(e.target.value))}
            className="px-2.5 py-2 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none"
          >
            <option value={4}>+4 bits (16 subnets)</option>
            <option value={5}>+5 bits (32 subnets)</option>
            <option value={6}>+6 bits (64 subnets)</option>
          </select>

          {plan.info.valid && (
            <div className="text-xs text-zinc-400 font-mono">
              Total: {plan.info.totalIps.toLocaleString()} IPs
            </div>
          )}
        </div>
        <div className="text-[11px] text-zinc-400">{plan.cloudNote}</div>
      </div>

      {plan.error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center gap-2 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{plan.error}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/80 text-xs font-medium text-zinc-300">
              Planned Subnets ({plan.subnets.length})
            </div>
            <div className="divide-y divide-zinc-800/70 max-h-[380px] overflow-y-auto">
              {plan.subnets.map((s) => (
                <div
                  key={s.name}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-medium shrink-0",
                        s.tier === "Public"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : s.tier === "Private"
                          ? "bg-sky-500/15 text-sky-300"
                          : "bg-amber-500/15 text-amber-300"
                      )}
                    >
                      {s.tier}
                    </span>
                    <span className="font-mono text-zinc-200 truncate">
                      {s.cidr}
                    </span>
                  </div>
                  <div className="text-right font-mono text-[11px] text-zinc-400 shrink-0">
                    {s.usableIps.toLocaleString()} hosts
                  </div>
                </div>
              ))}
            </div>
          </div>

          <CodeEditor
            label="vpc-subnets.tf"
            value={plan.terraformLocals}
            readOnly
            minHeight="h-[340px]"
            downloadFilename="vpc-subnets.tf"
          />
        </div>
      )}
    </div>
  );
}
