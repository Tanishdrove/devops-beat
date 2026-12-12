"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
  Position,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import {
  Cloud,
  Code2,
  Database,
  Globe,
  ImageDown,
  Layers,
  Plus,
  Search,
  Server,
  Shield,
  Trash2,
} from "lucide-react";
import {
  exportInfraToMermaid,
  INFRA_PALETTE,
  INFRA_TEMPLATES,
  type CloudVendor,
  type InfraEdgeItem,
  type InfraNodeItem,
  type InfraPaletteItem,
} from "@/lib/tools/infraDiagram";
import { exportElementAsPng } from "@/lib/exportImage";
import { CodeEditor } from "@/components/CodeEditor";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "devops-beat-infra-diagram";

const VENDOR_STYLE: Record<
  CloudVendor,
  { border: string; badgeBg: string; badgeText: string; label: string }
> = {
  aws: {
    border: "#f59e0b",
    badgeBg: "rgba(245, 158, 11, 0.16)",
    badgeText: "#f59e0b",
    label: "AWS",
  },
  azure: {
    border: "#38bdf8",
    badgeBg: "rgba(56, 189, 248, 0.16)",
    badgeText: "#38bdf8",
    label: "AZURE",
  },
  gcp: {
    border: "#10b981",
    badgeBg: "rgba(16, 185, 129, 0.16)",
    badgeText: "#10b981",
    label: "GCP",
  },
  common: {
    border: "#a78bfa",
    badgeBg: "rgba(167, 139, 250, 0.16)",
    badgeText: "#a78bfa",
    label: "INFRA",
  },
};

function VendorIcon({ vendor, label }: { vendor: CloudVendor; label: string }) {
  const lower = label.toLowerCase();
  const color = VENDOR_STYLE[vendor].badgeText;
  if (lower.includes("sql") || lower.includes("rds") || lower.includes("s3") || lower.includes("blob") || lower.includes("storage") || lower.includes("redis")) {
    return <Database className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  }
  if (lower.includes("waf") || lower.includes("vault") || lower.includes("firewall")) {
    return <Shield className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  }
  if (lower.includes("cloudfront") || lower.includes("front door") || lower.includes("users") || lower.includes("lb") || lower.includes("alb") || lower.includes("gateway")) {
    return <Globe className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  }
  if (lower.includes("eks") || lower.includes("aks") || lower.includes("gke")) {
    return <Layers className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  }
  if (vendor === "common") {
    return <Server className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
  }
  return <Cloud className="w-3.5 h-3.5 shrink-0" style={{ color }} />;
}

function toFlowNode(item: InfraNodeItem, isSelected: boolean): Node {
  const vs = VENDOR_STYLE[item.vendor];
  return {
    id: item.id,
    position: { x: item.x, y: item.y },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    data: {
      item,
      label: (
        <div className="text-left">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <VendorIcon vendor={item.vendor} label={item.label} />
              <span className="text-xs font-semibold text-zinc-100 truncate">
                {item.label}
              </span>
            </div>
            <span
              className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0"
              style={{ background: vs.badgeBg, color: vs.badgeText }}
            >
              {vs.label}
            </span>
          </div>
          {item.subtitle && (
            <div className="text-[10px] text-zinc-400 mt-1 truncate">
              {item.subtitle}
            </div>
          )}
        </div>
      ),
    },
    style: {
      width: 175,
      borderRadius: 12,
      padding: "8px 10px",
      background: "var(--color-zinc-900)",
      border: isSelected ? `2.5px solid ${vs.border}` : `2px solid ${vs.border}`,
      boxShadow: "3px 3px 0px var(--sketch-shadow, #020617)",
      cursor: "grab",
    },
  };
}

function toFlowEdge(e: InfraEdgeItem): Edge {
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    label: e.label,
    markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
    style: { stroke: "#64748b", strokeWidth: 1.8 },
    labelStyle: { fill: "#cbd5e1", fontSize: 10, fontFamily: "monospace" },
    labelBgStyle: { fill: "#0f172a", fillOpacity: 0.85 },
  };
}

export function InfraDiagramBuilder() {
  const initialTemplate = INFRA_TEMPLATES["AWS 3-Tier Web"];
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(
    initialTemplate.nodes.map((n) => toFlowNode(n, false))
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(
    initialTemplate.edges.map(toFlowEdge)
  );
  const [vendorTab, setVendorTab] = useState<"all" | CloudVendor>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showMermaid, setShowMermaid] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(100);

  // Restore saved diagram on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          nodes?: InfraNodeItem[];
          edges?: InfraEdgeItem[];
        };
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          requestAnimationFrame(() => {
            setNodes(parsed.nodes!.map((n) => toFlowNode(n, false)));
            setEdges((parsed.edges || []).map(toFlowEdge));
          });
        }
      }
    } catch {
      // ignore invalid storage
    }
  }, [setNodes, setEdges]);

  const currentItems = useMemo<{
    nodeItems: InfraNodeItem[];
    edgeItems: InfraEdgeItem[];
  }>(() => {
    const nodeItems = nodes.map((n) => {
      const raw = (n.data as { item?: InfraNodeItem })?.item;
      return {
        id: n.id,
        label: raw?.label || n.id,
        subtitle: raw?.subtitle || "",
        vendor: raw?.vendor || "common",
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
      };
    });
    const edgeItems = edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: typeof e.label === "string" ? e.label : undefined,
    }));
    return { nodeItems, edgeItems };
  }, [nodes, edges]);

  // Auto-save diagram
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          nodes: currentItems.nodeItems,
          edges: currentItems.edgeItems,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [currentItems]);

  const mermaidCode = useMemo(
    () => exportInfraToMermaid(currentItems.nodeItems, currentItems.edgeItems),
    [currentItems]
  );

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
            style: { stroke: "#64748b", strokeWidth: 1.8 },
          },
          eds
        )
      ),
    [setEdges]
  );

  const handleAddNode = (p: InfraPaletteItem) => {
    nextIdRef.current += 1;
    const id = `node_${nextIdRef.current}`;
    const newItem: InfraNodeItem = {
      id,
      label: p.label,
      subtitle: p.subtitle,
      vendor: p.vendor,
      x: 120 + (nodes.length % 4) * 60,
      y: 80 + (nodes.length % 4) * 55,
    };
    setNodes((prev) => [...prev, toFlowNode(newItem, true)]);
    setSelectedId(id);
  };

  const loadTemplate = (name: string) => {
    const tpl = INFRA_TEMPLATES[name];
    if (!tpl) return;
    setNodes(tpl.nodes.map((n) => toFlowNode(n, false)));
    setEdges(tpl.edges.map(toFlowEdge));
    setSelectedId(null);
  };

  const selectedItem = useMemo(
    () => currentItems.nodeItems.find((n) => n.id === selectedId) || null,
    [currentItems.nodeItems, selectedId]
  );

  const updateSelectedNode = (patch: Partial<InfraNodeItem>) => {
    if (!selectedId) return;
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== selectedId) return n;
        const raw = (n.data as { item?: InfraNodeItem })?.item;
        const nextItem: InfraNodeItem = {
          id: n.id,
          label: patch.label ?? raw?.label ?? n.id,
          subtitle: patch.subtitle ?? raw?.subtitle ?? "",
          vendor: raw?.vendor || "common",
          x: n.position.x,
          y: n.position.y,
        };
        return toFlowNode(nextItem, true);
      })
    );
  };

  const deleteSelectedNode = () => {
    if (!selectedId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedId));
    setEdges((prev) =>
      prev.filter((e) => e.source !== selectedId && e.target !== selectedId)
    );
    setSelectedId(null);
  };

  const filteredPalette = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INFRA_PALETTE.filter((p) => {
      if (vendorTab !== "all" && p.vendor !== vendorTab) return false;
      if (!q) return true;
      return (
        p.label.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    });
  }, [vendorTab, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Cloud Infra Diagram Builder
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Click AWS, Azure, GCP, or Infra icons to add nodes, drag handles to connect services, and export PNG or Mermaid.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Object.keys(INFRA_TEMPLATES).map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => loadTemplate(name)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setNodes([]);
              setEdges([]);
              setSelectedId(null);
            }}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-400 cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left: Cloud Icon Palette */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 flex flex-col gap-3 h-[540px]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search AWS, Azure, GCP..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-5 gap-1">
            {(["all", "aws", "azure", "gcp", "common"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVendorTab(v)}
                className={cn(
                  "py-1 rounded text-[10px] font-semibold uppercase cursor-pointer",
                  vendorTab === v
                    ? "bg-zinc-700 text-white"
                    : "bg-zinc-950 text-zinc-400 hover:bg-zinc-800"
                )}
              >
                {v === "common" ? "K8s" : v}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredPalette.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAddNode(item)}
                className="w-full px-2.5 py-2 rounded-lg border border-zinc-800 bg-zinc-950/70 hover:bg-zinc-800 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <VendorIcon vendor={item.vendor} label={item.label} />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-100 truncate">
                      {item.label}
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <Plus className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Interactive Canvas */}
        <div className="lg:col-span-3 flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[540px]">
          <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-zinc-400">
              Drag nodes • Connect right→left handles • Click node to edit
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMermaid((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-sky-300 cursor-pointer"
              >
                <Code2 className="w-3 h-3" />
                {showMermaid ? "Hide Mermaid" : "Mermaid"}
              </button>
              <button
                type="button"
                onClick={() =>
                  canvasRef.current &&
                  exportElementAsPng(canvasRef.current, "cloud-infra-diagram.png")
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-emerald-300 cursor-pointer"
              >
                <ImageDown className="w-3 h-3" />
                Export PNG
              </button>
            </div>
          </div>

          <div ref={canvasRef} className="flex-1 bg-zinc-950">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_e, node) => setSelectedId(node.id)}
              onPaneClick={() => setSelectedId(null)}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#27272a" gap={18} />
              <Controls />
            </ReactFlow>
          </div>

          {selectedItem && (
            <div className="border-t border-zinc-800 bg-zinc-900/95 px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-400 font-medium">Edit Node:</span>
              <input
                type="text"
                value={selectedItem.label}
                onChange={(e) => updateSelectedNode({ label: e.target.value })}
                placeholder="Label"
                className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-100 w-40"
              />
              <input
                type="text"
                value={selectedItem.subtitle}
                onChange={(e) =>
                  updateSelectedNode({ subtitle: e.target.value })
                }
                placeholder="Subtitle (e.g. Private Subnet)"
                className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-300 flex-1 min-w-[160px]"
              />
              <button
                type="button"
                onClick={deleteSelectedNode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {showMermaid && (
        <CodeEditor
          label="architecture.mmd (Mermaid Flowchart)"
          value={mermaidCode}
          readOnly
          minHeight="h-[180px]"
          downloadFilename="architecture.mmd"
        />
      )}
    </div>
  );
}
