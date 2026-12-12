"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Position,
  type Node,
  type Edge,
} from "@xyflow/react";
import { Network, AlertCircle, Globe, Shield, Code2, List, Plus, Trash2, Wand2, ImageDown, RotateCcw, ShieldCheck } from "lucide-react";
import { exportElementAsPng } from "@/lib/exportImage";
import {
  planVpcSubnets,
  suggestNextFreeCidr,
  validateCustomSubnet,
  type CloudProvider,
  type CustomSubnetInput,
  type PlannedSubnet,
} from "@/lib/tools/cidr";
import { CodeEditor } from "@/components/CodeEditor";
import { cn } from "@/lib/utils";

function buildNetworkGraph(
  cloud: CloudProvider,
  vpcCidr: string,
  subnets: PlannedSubnet[],
  enableIgw: boolean,
  enableNat: boolean,
  enableVpn: boolean,
  onPremCidr: string,
  vpnValid: boolean,
  disabledSet: Set<string>,
  selectedSubnetName: string | null
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  const gwLabel =
    cloud === "aws"
      ? "Internet Gateway"
      : cloud === "azure"
      ? "Azure Public Edge"
      : "Cloud Internet Gateway";
  const natLabel =
    cloud === "aws"
      ? "NAT Gateway"
      : cloud === "azure"
      ? "NAT Gateway"
      : "Cloud NAT";
  const vpcLabel =
    cloud === "aws"
      ? `AWS VPC (${vpcCidr})`
      : cloud === "azure"
      ? `Azure VNet (${vpcCidr})`
      : `GCP VPC (${vpcCidr})`;

  // Top: Internet / IGW node (clickable to toggle IGW)
  nodes.push({
    id: "igw",
    position: { x: 220, y: 10 },
    sourcePosition: Position.Bottom,
    data: {
      label: (
        <div className="text-center">
          <div className="text-[11px] font-semibold text-zinc-100">
            {gwLabel}
          </div>
          <div className="text-[10px] text-emerald-300 mt-0.5">
            {enableIgw ? "Active (click to disable)" : "Disabled (click to enable)"}
          </div>
        </div>
      ),
    },
    style: {
      width: 190,
      borderRadius: 12,
      padding: "8px 10px",
      background: "var(--color-zinc-900)",
      border: enableIgw
        ? "2px solid var(--color-emerald-400)"
        : "2px dashed var(--color-zinc-600)",
      boxShadow: "3px 3px 0px var(--sketch-shadow, #020617)",
      opacity: enableIgw ? 1 : 0.55,
      cursor: "pointer",
    },
  });

  // VPC / VNet header node
  nodes.push({
    id: "vpc",
    position: { x: 20, y: 10 },
    sourcePosition: Position.Bottom,
    data: {
      label: (
        <div className="text-left">
          <div className="text-[11px] font-semibold text-zinc-100 font-mono">
            {vpcLabel}
          </div>
          <div className="text-[10px] text-zinc-400 mt-0.5">
            {subnets.length - disabledSet.size} active subnets
          </div>
        </div>
      ),
    },
    style: {
      width: 175,
      borderRadius: 10,
      padding: "8px 10px",
      background: "var(--color-zinc-900)",
      border: "1px solid var(--color-zinc-700)",
    },
  });

  // NAT Gateway node (clickable to toggle NAT)
  nodes.push({
    id: "nat",
    position: { x: 220, y: 110 },
    sourcePosition: Position.Bottom,
    targetPosition: Position.Top,
    data: {
      label: (
        <div className="text-center">
          <div className="text-[11px] font-semibold text-zinc-100">
            {natLabel}
          </div>
          <div className="text-[10px] text-sky-300 mt-0.5">
            {enableNat ? "Active (click to toggle)" : "Disabled (click to enable)"}
          </div>
        </div>
      ),
    },
    style: {
      width: 190,
      borderRadius: 10,
      padding: "8px 10px",
      background: "var(--color-zinc-900)",
      border: enableNat && enableIgw
        ? "1px solid var(--color-sky-400)"
        : "1px dashed var(--color-zinc-600)",
      opacity: enableNat && enableIgw ? 1 : 0.55,
      cursor: "pointer",
    },
  });

  if (enableIgw && enableNat) {
    edges.push({
      id: "igw->nat",
      source: "igw",
      target: "nat",
      animated: true,
      markerEnd: { type: MarkerType.ArrowClosed, color: "#38bdf8" },
      style: { stroke: "#38bdf8", strokeWidth: 1.5 },
    });
  }

  if (enableVpn) {
    nodes.push({
      id: "onprem",
      position: { x: 430, y: 10 },
      sourcePosition: Position.Bottom,
      data: {
        label: (
          <div className="text-center">
            <div className="text-[11px] font-semibold text-zinc-100">
              On-Premises / Office
            </div>
            <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
              {onPremCidr}
            </div>
          </div>
        ),
      },
      style: {
        width: 185,
        borderRadius: 10,
        padding: "8px 10px",
        background: "var(--color-zinc-900)",
        border: vpnValid
          ? "1px solid #a855f7"
          : "1px solid var(--color-rose-400)",
      },
    });

    nodes.push({
      id: "vpn",
      position: { x: 430, y: 110 },
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
      data: {
        label: (
          <div className="text-center">
            <div className="text-[11px] font-semibold text-zinc-100">
              Site-to-Site VPN GW
            </div>
            <div className="text-[10px] text-purple-400 mt-0.5">
              {vpnValid ? "IPSec Tunnel (click to toggle)" : "CIDR Overlap Error"}
            </div>
          </div>
        ),
      },
      style: {
        width: 185,
        borderRadius: 10,
        padding: "8px 10px",
        background: "var(--color-zinc-900)",
        border: vpnValid ? "1px solid #a855f7" : "1px solid var(--color-rose-400)",
        cursor: "pointer",
      },
    });

    edges.push({
      id: "onprem->vpn",
      source: "onprem",
      target: "vpn",
      animated: vpnValid,
      style: {
        stroke: vpnValid ? "#a855f7" : "#f43f5e",
        strokeDasharray: "5 4",
        strokeWidth: 1.8,
      },
    });
  }

  // Group subnets by tier into 3 columns: Public (x=10), Private (x=220), Database (x=430)
  const tiers: PlannedSubnet["tier"][] = ["Public", "Private", "Database"];
  const colX: Record<PlannedSubnet["tier"], number> = {
    Public: 10,
    Private: 220,
    Database: 430,
  };

  for (const tier of tiers) {
    const tierSubnets = subnets.filter((s) => s.tier === tier);
    tierSubnets.forEach((s, idx) => {
      const isDisabled = disabledSet.has(s.name);
      const isSelected = selectedSubnetName === s.name;
      const y = 215 + idx * 84;
      const accentColor =
        tier === "Public"
          ? "var(--color-emerald-400)"
          : tier === "Private"
          ? "var(--color-sky-400)"
          : "var(--color-amber-400)";

      nodes.push({
        id: `subnet:${s.name}`,
        position: { x: colX[tier], y },
        targetPosition: Position.Top,
        data: {
          label: (
            <div className="text-left">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
                  {tier} • {s.az}
                </span>
                {isDisabled && (
                  <span className="text-[9px] text-rose-400">OFF</span>
                )}
              </div>
              <div className="font-mono text-xs font-semibold text-zinc-100 mt-0.5">
                {s.cidr}
              </div>
              <div className="text-[10px] text-zinc-400">
                {s.usableIps.toLocaleString()} usable IPs
              </div>
            </div>
          ),
        },
        style: {
          width: 185,
          borderRadius: 12,
          padding: "8px 10px",
          background: "var(--color-zinc-900)",
          border: isSelected
            ? `2.5px solid ${accentColor}`
            : isDisabled
            ? "2px dashed var(--color-zinc-700)"
            : `2px solid ${accentColor}`,
          boxShadow: "3px 3px 0px var(--sketch-shadow, #020617)",
          opacity: isDisabled ? 0.45 : 1,
          cursor: "pointer",
        },
      });

      if (!isDisabled) {
        if (tier === "Public" && enableIgw) {
          edges.push({
            id: `igw->${s.name}`,
            source: "igw",
            target: `subnet:${s.name}`,
            markerEnd: { type: MarkerType.ArrowClosed, color: "#10b981" },
            style: { stroke: "#10b981", strokeWidth: 1.5 },
          });
        }
        if (tier === "Private" && enableIgw && enableNat) {
          edges.push({
            id: `nat->${s.name}`,
            source: "nat",
            target: `subnet:${s.name}`,
            markerEnd: { type: MarkerType.ArrowClosed, color: "#38bdf8" },
            style: { stroke: "#38bdf8", strokeWidth: 1.5 },
          });
        }
        if (tier === "Private" && enableVpn && vpnValid) {
          edges.push({
            id: `vpn->${s.name}`,
            source: "vpn",
            target: `subnet:${s.name}`,
            style: {
              stroke: "#a855f7",
              strokeDasharray: "4 4",
              strokeWidth: 1.4,
            },
          });
        }
      }
    });
  }

  // Connect Private -> Database (internal east-west)
  const activePrivate = subnets.find(
    (s) => s.tier === "Private" && !disabledSet.has(s.name)
  );
  const activeDb = subnets.filter(
    (s) => s.tier === "Database" && !disabledSet.has(s.name)
  );
  if (activePrivate) {
    for (const db of activeDb) {
      edges.push({
        id: `${activePrivate.name}->${db.name}`,
        source: `subnet:${activePrivate.name}`,
        target: `subnet:${db.name}`,
        style: { stroke: "#f59e0b", strokeDasharray: "4 4", strokeWidth: 1.3 },
      });
    }
  }

  return { nodes, edges };
}

export function CidrPlanner() {
  const [vpcCidr, setVpcCidr] = useState("10.0.0.0/16");
  const [cloud, setCloud] = useState<CloudProvider>("aws");
  const [azCount, setAzCount] = useState<2 | 3>(3);
  const [offset, setOffset] = useState(4);
  const [enableIgw, setEnableIgw] = useState(true);
  const [enableNat, setEnableNat] = useState(true);
  const [enableVpn, setEnableVpn] = useState(false);
  const [onPremCidr, setOnPremCidr] = useState("192.168.100.0/24");
  const [disabledSubnets, setDisabledSubnets] = useState<string[]>([]);
  const [customSubnets, setCustomSubnets] = useState<CustomSubnetInput[]>([]);
  const [customName, setCustomName] = useState("eks-pods");
  const [customTier, setCustomTier] = useState<PlannedSubnet["tier"]>("Private");
  const [customCidr, setCustomCidr] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);
  const [selectedSubnetName, setSelectedSubnetName] = useState<string | null>(
    null
  );
  const [rightTab, setRightTab] = useState<"terraform" | "table">("terraform");
  const topologyRef = useRef<HTMLDivElement>(null);

  const plan = useMemo(
    () =>
      planVpcSubnets(vpcCidr, azCount, offset, cloud, {
        enableIgw,
        enableNat,
        enableVpn,
        onPremCidr,
        disabledSubnets,
        customSubnets,
      }),
    [
      vpcCidr,
      azCount,
      offset,
      cloud,
      enableIgw,
      enableNat,
      enableVpn,
      onPremCidr,
      disabledSubnets,
      customSubnets,
    ]
  );

  const handleAutoPickCidr = () => {
    const next = suggestNextFreeCidr(vpcCidr, plan.subnets, offset);
    if (next) {
      setCustomCidr(next);
      setCustomError(null);
    } else {
      setCustomError("No free subnet slots left in this VPC CIDR.");
    }
  };

  const handleAddCustomSubnet = (e: React.FormEvent) => {
    e.preventDefault();
    const candidateCidr =
      customCidr.trim() || suggestNextFreeCidr(vpcCidr, plan.subnets, offset);
    if (!candidateCidr) {
      setCustomError("Enter a CIDR block or click Next Free.");
      return;
    }
    const input: CustomSubnetInput = {
      name: customName,
      tier: customTier,
      az: cloud === "aws" ? "az-a" : "region-primary",
      cidr: candidateCidr,
    };
    const check = validateCustomSubnet(vpcCidr, input, plan.subnets, cloud);
    if (check.error || !check.subnet) {
      setCustomError(check.error || "Invalid custom subnet");
      return;
    }
    setCustomSubnets((prev) => [...prev, input]);
    setCustomCidr("");
    setCustomError(null);
    setSelectedSubnetName(check.subnet.name);
  };

  const handleRemoveCustomSubnet = (name: string) => {
    setCustomSubnets((prev) =>
      prev.filter(
        (c) =>
          (c.name.trim().toLowerCase().replace(/[^a-z0-9-_]+/g, "-") || "") !==
          name
      )
    );
    if (selectedSubnetName === name) setSelectedSubnetName(null);
  };

  const disabledSet = useMemo(
    () => new Set(disabledSubnets),
    [disabledSubnets]
  );

  const allocatedIps = useMemo(() => {
    return plan.subnets
      .filter((s) => !disabledSet.has(s.name))
      .reduce((acc, s) => {
        const prefix = Number(s.cidr.split("/")[1]);
        return acc + (Number.isFinite(prefix) ? Math.pow(2, 32 - prefix) : 0);
      }, 0);
  }, [plan.subnets, disabledSet]);

  const utilizationPct =
    plan.info.valid && plan.info.totalIps > 0
      ? Math.min(100, Math.round((allocatedIps / plan.info.totalIps) * 100))
      : 0;

  const applyScenarioPreset = (preset: "web" | "k8s" | "startup") => {
    setDisabledSubnets([]);
    setSelectedSubnetName(null);
    setEnableIgw(true);
    if (preset === "web") {
      setVpcCidr("10.0.0.0/16");
      setAzCount(3);
      setOffset(4);
      setEnableNat(true);
      setCustomSubnets([]);
    } else if (preset === "k8s") {
      setVpcCidr("10.10.0.0/16");
      setAzCount(3);
      setOffset(4);
      setEnableNat(true);
      setCustomSubnets([
        {
          name: "k8s-pods",
          tier: "Private",
          az: cloud === "aws" ? "az-a" : "region-primary",
          cidr: "10.10.160.0/19",
        },
      ]);
    } else {
      setVpcCidr("10.20.0.0/20");
      setAzCount(2);
      setOffset(4);
      setEnableNat(false);
      setCustomSubnets([]);
    }
  };

  const handleReset = () => {
    setDisabledSubnets([]);
    setCustomSubnets([]);
    setSelectedSubnetName(null);
    setEnableIgw(true);
    setEnableNat(true);
    setCustomError(null);
  };

  const graph = useMemo(
    () =>
      buildNetworkGraph(
        cloud,
        plan.info.valid ? plan.info.cidr : vpcCidr,
        plan.subnets,
        enableIgw,
        enableNat,
        enableVpn,
        onPremCidr,
        Boolean(plan.vpnStatus?.valid),
        disabledSet,
        selectedSubnetName
      ),
    [
      cloud,
      plan.info,
      plan.subnets,
      plan.vpnStatus,
      vpcCidr,
      enableIgw,
      enableNat,
      enableVpn,
      onPremCidr,
      disabledSet,
      selectedSubnetName,
    ]
  );

  const selectedSubnet = useMemo(
    () => plan.subnets.find((s) => s.name === selectedSubnetName) || null,
    [plan.subnets, selectedSubnetName]
  );

  const toggleSubnet = (name: string) => {
    setDisabledSubnets((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const handleNodeClick = (_e: React.MouseEvent, node: Node) => {
    if (node.id === "igw") {
      setEnableIgw((v) => !v);
      return;
    }
    if (node.id === "nat") {
      setEnableNat((v) => !v);
      return;
    }
    if (node.id === "vpn") {
      setEnableVpn((v) => !v);
      return;
    }
    if (node.id.startsWith("subnet:")) {
      const name = node.id.replace("subnet:", "");
      setSelectedSubnetName(name);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">
            Multi-Cloud VPC CIDR &amp; Topology Planner
          </h1>
          <p className="text-xs text-zinc-400">
            Click nodes in the network diagram to toggle IGW/NAT routing or enable/disable subnets—Terraform updates live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-zinc-500">Scenario:</span>
          <button
            type="button"
            onClick={() => applyScenarioPreset("web")}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            3-Tier Web
          </button>
          <button
            type="button"
            onClick={() => applyScenarioPreset("k8s")}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            EKS / AKS Cluster
          </button>
          <button
            type="button"
            onClick={() => applyScenarioPreset("startup")}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 transition-colors cursor-pointer"
          >
            Startup /20
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            title="Reset custom & disabled subnets"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Cloud provider"
            value={cloud}
            onChange={(e) => {
              setCloud(e.target.value as CloudProvider);
              setSelectedSubnetName(null);
            }}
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

          <button
            type="button"
            onClick={() => setEnableVpn((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-2 text-xs rounded-lg border transition-colors cursor-pointer",
              enableVpn
                ? "border-purple-500/40 bg-purple-500/15 text-purple-300"
                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
            )}
            title="Toggle Site-to-Site VPN & On-Premises CIDR overlap check"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Site-to-Site VPN
          </button>

          {plan.info.valid && (
            <div className="text-xs text-zinc-400 font-mono">
              Total: {plan.info.totalIps.toLocaleString()} IPs
            </div>
          )}
        </div>

        {enableVpn && (
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-zinc-800/70">
            <span className="text-[11px] font-medium text-purple-300">
              On-Premises CIDR:
            </span>
            <input
              type="text"
              value={onPremCidr}
              onChange={(e) => setOnPremCidr(e.target.value)}
              aria-label="On-Premises CIDR"
              placeholder="192.168.100.0/24"
              className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none w-44"
            />
            {plan.vpnStatus?.valid ? (
              <span className="text-[11px] text-emerald-300">
                ✓ No overlap with VPC — ready for IPSec/VPN routing
              </span>
            ) : (
              <span className="text-[11px] text-rose-400">
                {plan.vpnStatus?.error}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span>{plan.cloudNote}</span>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Globe className="w-3 h-3" /> IGW: {enableIgw ? "On" : "Off"}
            </span>
            <span className="inline-flex items-center gap-1 text-sky-300">
              <Shield className="w-3 h-3" /> NAT: {enableNat ? "On" : "Off"}
            </span>
          </div>
        </div>

        {plan.info.valid && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span>
                IP Space Allocated: {allocatedIps.toLocaleString()} /{" "}
                {plan.info.totalIps.toLocaleString()} ({utilizationPct}%)
              </span>
              <span className="text-emerald-300">
                {Math.max(0, plan.info.totalIps - allocatedIps).toLocaleString()} free
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-950 overflow-hidden border border-zinc-800">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${utilizationPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Add Custom Subnet Bar */}
        <form
          onSubmit={handleAddCustomSubnet}
          className="pt-2.5 border-t border-zinc-800/80 flex flex-wrap items-center gap-2"
        >
          <span className="text-[11px] font-medium text-zinc-300 mr-1">
            Add Custom Subnet:
          </span>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Name (e.g. eks-pods)"
            aria-label="Custom subnet name"
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none w-36"
          />
          <select
            aria-label="Custom subnet tier"
            value={customTier}
            onChange={(e) =>
              setCustomTier(e.target.value as PlannedSubnet["tier"])
            }
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none"
          >
            <option value="Public">Tier: Public</option>
            <option value="Private">Tier: Private</option>
            <option value="Database">Tier: Database</option>
          </select>
          <input
            type="text"
            value={customCidr}
            onChange={(e) => {
              setCustomCidr(e.target.value);
              setCustomError(null);
            }}
            placeholder="CIDR (auto if blank)"
            aria-label="Custom subnet CIDR"
            className="px-2.5 py-1.5 text-xs font-mono rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none w-40"
          />
          <button
            type="button"
            onClick={handleAutoPickCidr}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            title="Auto-fill next non-overlapping CIDR"
          >
            <Wand2 className="w-3.5 h-3.5 text-sky-400" />
            Next Free
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 text-emerald-300 font-medium cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
          {customError && (
            <span className="text-[11px] text-rose-400">{customError}</span>
          )}
        </form>
      </div>

      {plan.error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center gap-2 text-xs text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{plan.error}</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Interactive Topology Diagram */}
          <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[500px]">
            <div className="px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/80 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-200">
                Interactive Network Topology
              </span>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] text-zinc-400">
                  Click IGW, NAT, or any Subnet
                </span>
                <button
                  type="button"
                  onClick={() =>
                    topologyRef.current &&
                    exportElementAsPng(
                      topologyRef.current,
                      `${cloud}-vpc-topology.png`
                    )
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                  title="Export Topology as PNG"
                >
                  <ImageDown className="w-3 h-3" />
                  PNG
                </button>
              </div>
            </div>

            <div ref={topologyRef} className="flex-1 bg-zinc-950">
              <ReactFlow
                nodes={graph.nodes}
                edges={graph.edges}
                onNodeClick={handleNodeClick}
                fitView
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#27272a" gap={18} />
                <Controls />
              </ReactFlow>
            </div>

            {selectedSubnet && (
              <div className="border-t border-zinc-800 bg-zinc-900/95 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-mono font-semibold text-zinc-100">
                    {selectedSubnet.name} ({selectedSubnet.cidr})
                  </div>
                  <div className="text-[11px] text-zinc-400 font-mono">
                    Range: {selectedSubnet.range} • {selectedSubnet.usableIps.toLocaleString()} usable IPs
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {selectedSubnet.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomSubnet(selectedSubnet.name)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleSubnet(selectedSubnet.name)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                      disabledSet.has(selectedSubnet.name)
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                    )}
                  >
                    {disabledSet.has(selectedSubnet.name)
                      ? "Enable Subnet"
                      : "Disable Subnet"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Terraform & Subnet Table */}
          <div className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[500px]">
            <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 flex items-center justify-between">
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-zinc-950 border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setRightTab("terraform")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                    rightTab === "terraform"
                      ? "bg-zinc-800 text-emerald-300"
                      : "text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Terraform
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("table")}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer",
                    rightTab === "table"
                      ? "bg-zinc-800 text-sky-300"
                      : "text-zinc-400 hover:text-zinc-200"
                  )}
                >
                  <List className="w-3.5 h-3.5" />
                  Subnets ({plan.subnets.length})
                </button>
              </div>
            </div>

            {rightTab === "terraform" ? (
              <CodeEditor
                label="vpc-subnets.tf"
                value={plan.terraformLocals}
                readOnly
                minHeight="h-[445px]"
                className="border-0 rounded-none"
                downloadFilename="vpc-subnets.tf"
              />
            ) : (
              <div className="flex-1 divide-y divide-zinc-800/70 overflow-y-auto">
                {plan.subnets.map((s) => {
                  const isDisabled = disabledSet.has(s.name);
                  return (
                    <div
                      key={s.name}
                      onClick={() => setSelectedSubnetName(s.name)}
                      className={cn(
                        "px-4 py-2.5 flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-zinc-800/40",
                        isDisabled && "opacity-45"
                      )}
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
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
