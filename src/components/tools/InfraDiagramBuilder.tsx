"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  MarkerType,
  NodeResizer,
  Position,
  SelectionMode,
  type NodeProps,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Cloud,
  Code2,
  Database,
  Diamond,
  Download,
  Hexagon,
  ImageDown,
  ImagePlus,
  Plus,
  Upload,
  Undo2,
  Redo2,
  Search,
  Square,
  SquareDashed,
  Trash2,
  Type,
} from "lucide-react";
import {
  exportInfraToDrawioXml,
  exportInfraToJson,
  exportInfraToMermaid,
  INFRA_CATEGORY_GROUP,
  INFRA_CATEGORY_GROUPS,
  parseInfraFromJson,
  INFRA_PALETTE,
  INFRA_TEMPLATES,
  type CloudVendor,
  type InfraEdgeItem,
  type InfraNodeItem,
  type InfraNodeKind,
  type InfraPaletteItem,
} from "@/lib/tools/infraDiagram";
import {
  downloadTextFile,
  exportElementAsPng,
  exportElementAsSvg,
} from "@/lib/exportImage";
import { CodeEditor } from "@/components/CodeEditor";
import { CloudServiceIcon } from "@/components/tools/CloudIcons";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "devops-beat-infra-diagram-v2";

const EDGE_COLORS = [
  { label: "Slate", value: "#94a3b8" },
  { label: "Amber", value: "#f59e0b" },
  { label: "Sky", value: "#38bdf8" },
  { label: "Emerald", value: "#10b981" },
  { label: "Purple", value: "#a855f7" },
  { label: "Pink", value: "#ec4899" },
];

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

const InfraEditContext = React.createContext<{
  renameNode: (id: string, label: string) => void;
  pushHistory: (key?: string) => void;
}>({ renameNode: () => {}, pushHistory: () => {} });

function InfraNode({ id, data, selected }: NodeProps) {
  const { renameNode, pushHistory } = React.useContext(InfraEditContext);
  const [editing, setEditing] = useState(false);
  const item = (data as { item?: InfraNodeItem }).item;
  const isGroup = item?.nodeKind === "group";
  const isText = item?.nodeKind === "text";

  const commit = (value: string) => {
    setEditing(false);
    if (value !== item?.label) renameNode(id, value);
  };

  return (
    <div
      style={{ display: "contents" }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
    >
      <NodeResizer
        keepAspectRatio={item?.nodeKind === "image"}
        isVisible={selected}
        onResizeStart={() => pushHistory()}
        minWidth={isText ? 60 : 80}
        minHeight={isText ? 24 : 40}
        color="#10b981"
        handleStyle={{ width: 9, height: 9, borderRadius: 2 }}
      />
      {!isGroup && <Handle type="target" position={Position.Left} />}
      {(data as { label?: React.ReactNode }).label}
      {!isGroup && <Handle type="source" position={Position.Right} />}
      {editing && (
        <input
          autoFocus
          defaultValue={item?.label ?? ""}
          onFocus={(e) => e.target.select()}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
            if (e.key === "Escape") setEditing(false);
          }}
          className="nodrag nopan absolute left-1 right-1 top-1 z-50 rounded border border-emerald-400 bg-zinc-950 px-1.5 py-0.5 text-xs text-zinc-100 outline-none"
        />
      )}
    </div>
  );
}

const nodeTypes = { infra: InfraNode };

function bwidth(item: InfraNodeItem, def: number, isSelected: boolean): number {
  const w = item.borderWidth ?? def;
  return isSelected ? w + 0.5 : w;
}

function ShapeEl({
  kind,
  fill,
  stroke,
  strokeWidth,
  dash,
}: {
  kind: InfraNodeKind | undefined;
  fill: string;
  stroke: string;
  strokeWidth: number;
  dash?: string;
}) {
  const p = {
    fill,
    stroke,
    strokeWidth,
    strokeDasharray: dash,
    vectorEffect: "non-scaling-stroke" as const,
  };
  if (kind === "hexagon") {
    return <polygon points="30,3 90,3 117,40 90,77 30,77 3,40" {...p} />;
  }
  if (kind === "cylinder") {
    return (
      <g>
        <path d="M3,14 L3,66 A57,12 0 0 0 117,66 L117,14" {...p} />
        <ellipse cx="60" cy="14" rx="57" ry="12" {...p} />
      </g>
    );
  }
  if (kind === "cloud") {
    return (
      <path
        d="M28 66 C12 66 4 54 8 42 C10 33 18 28 26 29 C28 16 42 8 56 12 C64 4 82 6 88 18 C102 16 114 26 112 40 C118 50 110 66 94 66 Z"
        {...p}
      />
    );
  }
  return <polygon points="60,3 117,40 60,77 3,40" {...p} />;
}

const SVG_SHAPES: InfraNodeKind[] = ["diamond", "hexagon", "cylinder", "cloud"];
const SHAPE_DEFAULT_COLOR: Record<string, string> = {
  diamond: "#f59e0b",
  hexagon: "#a855f7",
  cylinder: "#10b981",
  cloud: "#38bdf8",
};

function defaultZIndex(kind?: InfraNodeKind): number {
  if (kind === "group") return -1;
  if (kind === "text") return 5;
  return 10;
}

function textStyles(item: InfraNodeItem) {
  const kind = item.nodeKind || "service";
  const isShape = kind === "diamond" || kind === "hexagon" || kind === "cylinder" || kind === "cloud";
  const base = kind === "group" ? 11 : isShape ? 11 : 12;
  const subBase = isShape ? 9 : 10;
  const defWeight = kind === "group" ? 700 : kind === "text" ? 500 : 600;
  const defAlign: "left" | "center" | "right" =
    kind === "box" || kind === "pill" || isShape || kind === "image" ? "center" : "left";
  const size = item.fontSize ?? base;
  const common = {
    fontStyle: item.italic ? "italic" : "normal",
    textAlign: item.align ?? defAlign,
  } as const;
  return {
    title: {
      ...common,
      fontSize: size,
      fontWeight: item.bold === undefined ? defWeight : item.bold ? 700 : 400,
      ...(item.textColor ? { color: item.textColor } : {}),
    } as React.CSSProperties,
    sub: {
      ...common,
      fontSize: Math.max(8, size - (base - subBase)),
    } as React.CSSProperties,
  };
}

function toFlowNode(
  item: InfraNodeItem,
  isSelected: boolean,
  iconId?: string
): Node {
  const z = item.zIndex ?? defaultZIndex(item.nodeKind);
  const ts = textStyles(item);

  if (item.nodeKind === "group") {
    const color = item.color || "#38bdf8";
    return {
      id: item.id,
      position: { x: item.x, y: item.y },
      type: "infra",
      width: item.width || 240,
      height: item.height || 260,
      zIndex: z,
      draggable: true,
      selectable: true,
      data: {
        item,
        label: (
          <div className="flex items-center justify-between gap-2 px-1">
            <span style={{ color, ...ts.title }}>
              {item.label}
            </span>
            {item.subtitle && (
              <span className="font-mono text-zinc-400" style={ts.sub}>
                {item.subtitle}
              </span>
            )}
          </div>
        ),
      },
      style: {
        borderRadius: 12,
        padding: "8px 10px",
        background:
          item.fill ?? `color-mix(in srgb, ${color} 6%, transparent)`,
        border: `${bwidth(item, 1.5, isSelected)}px ${item.borderStyle ?? "solid"} ${color}`,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "flex-start",
        cursor: "grab",
      },
    };
  }

  if (item.nodeKind === "text") {
    return {
      id: item.id,
      position: { x: item.x, y: item.y },
      type: "infra",
      width: item.width,
      height: item.height,
      zIndex: z,
      data: {
        item,
        label: (
          <div className="text-zinc-200 whitespace-pre-wrap" style={ts.title}>
            {item.label || "Text note"}
          </div>
        ),
      },
      style: {
        minWidth: 60,
        borderRadius: 8,
        padding: "6px 10px",
        background: item.fill ?? "var(--color-zinc-900)",
        border: isSelected
          ? "2px solid var(--color-emerald-400)"
          : `${item.borderWidth ?? 1.5}px ${item.borderStyle ?? "dashed"} ${
              item.color ?? "var(--sketch-border, #475569)"
            }`,
        cursor: "grab",
      },
    };
  }

  if (item.nodeKind === "box" || item.nodeKind === "pill") {
    const color = item.color || "#38bdf8";
    return {
      id: item.id,
      position: { x: item.x, y: item.y },
      type: "infra",
      width: item.width ?? 155,
      height: item.height,
      zIndex: z,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        item,
        label: (
          <div className="text-center">
            <div className="text-zinc-100" style={ts.title}>
              {item.label}
            </div>
            {item.subtitle && (
              <div className="text-zinc-400 mt-0.5" style={ts.sub}>
                {item.subtitle}
              </div>
            )}
          </div>
        ),
      },
      style: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: item.nodeKind === "pill" ? 9999 : 10,
        padding: "10px 14px",
        background: item.fill ?? "var(--color-zinc-900)",
        border: `${bwidth(item, 2, isSelected)}px ${item.borderStyle ?? "solid"} ${color}`,
        boxShadow: "3px 3px 0px var(--sketch-shadow, #020617)",
        cursor: "grab",
      },
    };
  }

  if (item.nodeKind === "image") {
    return {
      id: item.id,
      position: { x: item.x, y: item.y },
      type: "infra",
      width: item.width ?? 80,
      height: item.height ?? 80,
      zIndex: z,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        item,
        label: (
          <div className="flex flex-col items-center w-full h-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageSrc}
              alt={item.label}
              draggable={false}
              className="flex-1 min-h-0 w-full object-contain pointer-events-none"
            />
            {item.label && (
              <div className="text-zinc-200 w-full" style={{ ...ts.title, textAlign: item.align ?? "center" }}>
                {item.label}
              </div>
            )}
          </div>
        ),
      },
      style: {
        background: "transparent",
        border: isSelected ? "1.5px dashed #10b981" : "1.5px solid transparent",
        boxShadow: "none",
        padding: 2,
        cursor: "grab",
      },
    };
  }

  if (item.nodeKind && SVG_SHAPES.includes(item.nodeKind)) {
    const color = item.color || SHAPE_DEFAULT_COLOR[item.nodeKind] || "#f59e0b";
    return {
      id: item.id,
      position: { x: item.x, y: item.y },
      type: "infra",
      width: item.width ?? 112,
      height: item.height ?? 80,
      zIndex: z,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        item,
        label: (
          <div className="relative flex items-center justify-center w-full h-full">
            <svg
              viewBox="0 0 120 80"
              className="absolute inset-0 w-full h-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <ShapeEl
                kind={item.nodeKind}
                fill={item.fill ?? "var(--color-zinc-900)"}
                stroke={color}
                strokeWidth={isSelected ? 3 : item.borderWidth ?? 2}
                dash={
                  item.borderStyle === "dashed"
                    ? "6 4"
                    : item.borderStyle === "dotted"
                    ? "2 3"
                    : undefined
                }
              />
            </svg>
            <div className="relative z-10 text-center px-3">
              <div className="text-zinc-100 leading-tight" style={ts.title}>
                {item.label}
              </div>
              {item.subtitle && (
                <div className="text-zinc-400" style={ts.sub}>
                  {item.subtitle}
                </div>
              )}
            </div>
          </div>
        ),
      },
      style: {
        background: "transparent",
        border: "none",
        boxShadow: "none",
        padding: 0,
        cursor: "grab",
      },
    };
  }

  if (item.labelBelow) {
    const size = item.iconSize ?? 44;
    return {
      id: item.id,
      position: { x: item.x, y: item.y },
      type: "infra",
      width: item.width ?? 110,
      height: item.height,
      zIndex: z,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      data: {
        item,
        label: (
          <div className="flex flex-col items-center gap-1 w-full">
            <span
              className="inline-flex shrink-0"
              style={{ width: size, height: size }}
            >
              <CloudServiceIcon
                id={iconId ?? item.iconId}
                vendor={item.vendor}
                label={item.label}
                className="w-full h-full"
              />
            </span>
            <div
              className="text-zinc-100"
              style={{ ...ts.title, textAlign: item.align ?? "center" }}
            >
              {item.label}
            </div>
            {item.subtitle && (
              <div
                className="text-zinc-400"
                style={{ ...ts.sub, textAlign: item.align ?? "center" }}
              >
                {item.subtitle}
              </div>
            )}
          </div>
        ),
      },
      style: {
        borderRadius: 10,
        padding: "6px",
        background: "transparent",
        border: isSelected ? "1.5px dashed #10b981" : "1.5px solid transparent",
        boxShadow: "none",
        cursor: "grab",
      },
    };
  }

  const vs = VENDOR_STYLE[item.vendor];
  return {
    id: item.id,
    position: { x: item.x, y: item.y },
    type: "infra",
    width: item.width ?? 175,
    height: item.height,
    zIndex: z,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    data: {
      item,
      label: (
        <div className="text-left">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="shrink-0 inline-flex"
                style={{
                  width: item.iconSize ?? 20,
                  height: item.iconSize ?? 20,
                }}
              >
                <CloudServiceIcon
                  id={iconId ?? item.iconId}
                  vendor={item.vendor}
                  label={item.label}
                  className="w-full h-full"
                />
              </span>
              <span className="text-zinc-100 truncate" style={ts.title}>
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
            <div className="text-zinc-400 mt-1 truncate" style={ts.sub}>
              {item.subtitle}
            </div>
          )}
        </div>
      ),
    },
    style: {
      borderRadius: 12,
      padding: "8px 10px",
      background: item.fill ?? "var(--color-zinc-900)",
      border: `${bwidth(item, 2, isSelected)}px ${item.borderStyle ?? "solid"} ${
        item.color ?? vs.border
      }`,
      boxShadow: "3px 3px 0px var(--sketch-shadow, #020617)",
      cursor: "grab",
    },
  };
}

function toFlowEdge(e: InfraEdgeItem): Edge {
  const color = e.color || "#94a3b8";
  return {
    id: e.id,
    source: e.source,
    target: e.target,
    type: e.edgeType || "smoothstep",
    label: e.label,
    data: {
      dashed: Boolean(e.dashed),
      color,
      fontSize: e.fontSize,
      thickness: e.thickness,
      startArrow: e.startArrow,
      endArrow: e.endArrow,
      edgeType: e.edgeType || "smoothstep",
    },
    markerEnd:
      e.endArrow === false
        ? undefined
        : { type: MarkerType.ArrowClosed, color },
    markerStart: e.startArrow
      ? { type: MarkerType.ArrowClosed, color }
      : undefined,
    style: {
      stroke: color,
      strokeWidth: e.thickness ?? 1.8,
      strokeDasharray: e.dashed ? "5 4" : undefined,
    },
    labelStyle: {
      fill: "var(--color-zinc-100)",
      fontSize: e.fontSize ?? 10,
      fontFamily: "monospace",
    },
    labelBgStyle: { fill: "var(--color-zinc-900)", fillOpacity: 0.92 },
  };
}

export function InfraDiagramBuilder() {
  const initialTemplate = INFRA_TEMPLATES["Enterprise VPC (Draw.io)"];
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(
    initialTemplate.nodes.map((n) => toFlowNode(n, false))
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(
    initialTemplate.edges.map(toFlowEdge)
  );
  const [vendorTab, setVendorTab] = useState<"all" | CloudVendor>("all");
  const [search, setSearch] = useState("");
  const [catGroup, setCatGroup] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [showMermaid, setShowMermaid] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const imageRef = useRef<HTMLInputElement>(null);
  const [snap, setSnap] = useState(true);
  const importRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(200);
  const nodesRef = useRef<Node[]>(nodes);
  const edgesRef = useRef<Edge[]>(edges);
  const pastRef = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const futureRef = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const clipboardRef = useRef<{
    nodes: InfraNodeItem[];
    edges: InfraEdgeItem[];
  } | null>(null);
  const [selectedCount, setSelectedCount] = useState(0);

  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
  });

  const pushHistory = useCallback((key?: string) => {
    if (key && lastKeyRef.current === key) return;
    lastKeyRef.current = key ?? null;
    pastRef.current.push({
      nodes: nodesRef.current,
      edges: edgesRef.current,
    });
    if (pastRef.current.length > 100) pastRef.current.shift();
    futureRef.current = [];
  }, []);

  const onSelectionChange = useCallback(
    ({ nodes: ns }: { nodes: Node[]; edges: Edge[] }) => {
      setSelectedCount(ns.length);
      setSelectedId(ns.length === 1 ? ns[0].id : null);
      if (ns.length > 0) setSelectedEdgeId(null);
    },
    []
  );

  const undo = () => {
    const prev = pastRef.current.pop();
    if (!prev) return;
    futureRef.current.push({
      nodes: nodesRef.current,
      edges: edgesRef.current,
    });
    lastKeyRef.current = null;
    setNodes(prev.nodes);
    setEdges(prev.edges);
    setSelectedId(null);
    setSelectedEdgeId(null);
  };

  const redo = () => {
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current.push({
      nodes: nodesRef.current,
      edges: edgesRef.current,
    });
    lastKeyRef.current = null;
    setNodes(next.nodes);
    setEdges(next.edges);
    setSelectedId(null);
    setSelectedEdgeId(null);
  };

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
        ...raw,
        id: n.id,
        label: raw?.label || n.id,
        subtitle: raw?.subtitle || "",
        vendor: raw?.vendor || "common",
        nodeKind: raw?.nodeKind || "service",
        width: n.width ?? raw?.width,
        height: n.height ?? raw?.height,
        color: raw?.color,
        zIndex: n.zIndex ?? raw?.zIndex,
        x: Math.round(n.position.x),
        y: Math.round(n.position.y),
      };
    });
    const edgeItems = edges.map((e) => {
      const d = e.data as {
        dashed?: boolean;
        color?: string;
        fontSize?: number;
        thickness?: number;
        startArrow?: boolean;
        endArrow?: boolean;
        edgeType?: "smoothstep" | "default";
      };
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: typeof e.label === "string" ? e.label : undefined,
        dashed: Boolean(d?.dashed),
        color: d?.color,
        fontSize: d?.fontSize,
        thickness: d?.thickness,
        startArrow: d?.startArrow,
        endArrow: d?.endArrow,
        edgeType: d?.edgeType || "smoothstep",
      };
    });
    return { nodeItems, edgeItems };
  }, [nodes, edges]);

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

  const runExport = (
    kind: "png" | "pngLight" | "svg" | "drawio" | "json" | "mermaid"
  ) => {
    setShowExport(false);
    const { nodeItems, edgeItems } = currentItems;
    if (kind === "pngLight" && canvasRef.current) {
      void exportElementAsPng(
        canvasRef.current,
        "cloud-infra-diagram-white.png",
        "#ffffff"
      );
    } else if (kind === "png" && canvasRef.current) {
      void exportElementAsPng(canvasRef.current, "cloud-infra-diagram.png");
    } else if (kind === "svg" && canvasRef.current) {
      void exportElementAsSvg(canvasRef.current, "cloud-infra-diagram.svg");
    } else if (kind === "drawio") {
      downloadTextFile(
        exportInfraToDrawioXml(nodeItems, edgeItems),
        "cloud-infra-diagram.drawio",
        "application/xml"
      );
    } else if (kind === "json") {
      downloadTextFile(
        exportInfraToJson(nodeItems, edgeItems),
        "cloud-infra-diagram.json",
        "application/json"
      );
    } else if (kind === "mermaid") {
      downloadTextFile(mermaidCode, "cloud-infra-diagram.mmd");
    }
  };

  const addImageNode = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 400_000) {
      window.alert("Image too large (max 400 KB). Use a smaller SVG/PNG.");
      return;
    }
    const src = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    pushHistory();
    nextIdRef.current += 1;
    const id = `node_${nextIdRef.current}`;
    const item: InfraNodeItem = {
      id,
      label: file.name.replace(/\.[^.]+$/, ""),
      subtitle: "",
      vendor: "common",
      nodeKind: "image",
      imageSrc: src,
      width: 80,
      height: 90,
      zIndex: 10,
      x: 140,
      y: 100,
    };
    setNodes((prev) => [
      ...prev.map((n) => ({ ...n, selected: false })),
      { ...toFlowNode(item, true), selected: true },
    ]);
    setSelectedId(id);
    setSelectedEdgeId(null);
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseInfraFromJson(await file.text());
    if (!parsed) {
      window.alert("Invalid diagram JSON file.");
      return;
    }
    pushHistory();
    setNodes(parsed.nodes.map((n) => toFlowNode(n, false)));
    setEdges(parsed.edges.map(toFlowEdge));
    setSelectedId(null);
    setSelectedEdgeId(null);
  };

  const onConnect = useCallback(
    (connection: Connection) => {
      pushHistory();
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            data: { dashed: false, color: "#94a3b8", edgeType: "smoothstep" },
            markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
            style: { stroke: "#94a3b8", strokeWidth: 1.8 },
          },
          eds
        )
      );
    },
    [setEdges, pushHistory]
  );

  const addCustomItem = (
    nodeKind: InfraNodeKind,
    label: string,
    subtitle = "",
    vendor: CloudVendor = "common",
    iconId?: string
  ) => {
    nextIdRef.current += 1;
    pushHistory();
    const id = `node_${nextIdRef.current}`;
    const newItem: InfraNodeItem = {
      id,
      label,
      subtitle,
      vendor,
      nodeKind,
      width: nodeKind === "group" ? 240 : undefined,
      height: nodeKind === "group" ? 260 : undefined,
      color:
        nodeKind === "group"
          ? "#38bdf8"
          : nodeKind === "diamond"
          ? "#f59e0b"
          : undefined,
      zIndex: defaultZIndex(nodeKind),
      iconId,
      x: 120 + (nodes.length % 4) * 50,
      y: 80 + (nodes.length % 4) * 45,
    };
    setNodes((prev) => [
      ...prev.map((n) => ({ ...n, selected: false })),
      { ...toFlowNode(newItem, true, iconId), selected: true },
    ]);
    setSelectedId(id);
    setSelectedEdgeId(null);
  };

  const handleAddNode = (p: InfraPaletteItem) => {
    const nodeKind: InfraNodeKind =
      p.id === "zone-vpc"
        ? "group"
        : p.id === "zone-text"
        ? "text"
        : "service";
    addCustomItem(nodeKind, p.label, p.subtitle, p.vendor, p.id);
  };

  const loadTemplate = (name: string) => {
    const tpl = INFRA_TEMPLATES[name];
    if (!tpl) return;
    pushHistory();
    setNodes(tpl.nodes.map((n) => toFlowNode(n, false)));
    setEdges(tpl.edges.map(toFlowEdge));
    setSelectedId(null);
    setSelectedEdgeId(null);
  };

  const selectedItem = useMemo(
    () => currentItems.nodeItems.find((n) => n.id === selectedId) || null,
    [currentItems.nodeItems, selectedId]
  );

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );

  const patchNode = (id: string, patch: Partial<InfraNodeItem>) => {
    const keys = Object.keys(patch);
    const continuous = [
      "label",
      "subtitle",
      "fontSize",
      "width",
      "height",
      "iconSize",
      "color",
      "fill",
      "textColor",
    ];
    pushHistory(
      keys.every((k) => continuous.includes(k))
        ? `${id}:${keys.join(",")}`
        : undefined
    );
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n;
        const raw = (n.data as { item?: InfraNodeItem })?.item;
        const nextItem: InfraNodeItem = {
          ...raw,
          ...patch,
          id: n.id,
          label: patch.label ?? raw?.label ?? n.id,
          subtitle: patch.subtitle ?? raw?.subtitle ?? "",
          vendor: raw?.vendor || "common",
          nodeKind: raw?.nodeKind || "service",
          width: patch.width ?? n.width ?? raw?.width,
          height: patch.height ?? n.height ?? raw?.height,
          color: patch.color ?? raw?.color,
          zIndex: patch.zIndex ?? n.zIndex ?? raw?.zIndex,
          x: n.position.x,
          y: n.position.y,
        };
        return { ...toFlowNode(nextItem, Boolean(n.selected)), selected: n.selected };
      })
    );
  };

  const updateSelectedNode = (patch: Partial<InfraNodeItem>) => {
    if (selectedId) patchNode(selectedId, patch);
  };

  const renameNode = (id: string, label: string) => patchNode(id, { label });

  const copySelection = () => {
    const ids = new Set(
      nodesRef.current.filter((n) => n.selected).map((n) => n.id)
    );
    if (ids.size === 0 && selectedId) ids.add(selectedId);
    if (ids.size === 0) return false;
    clipboardRef.current = {
      nodes: currentItems.nodeItems.filter((n) => ids.has(n.id)),
      edges: currentItems.edgeItems.filter(
        (e) => ids.has(e.source) && ids.has(e.target)
      ),
    };
    return true;
  };

  const pasteClipboard = () => {
    const clip = clipboardRef.current;
    if (!clip) return;
    pushHistory();
    const idMap = new Map<string, string>();
    const newNodes = clip.nodes.map((n) => {
      nextIdRef.current += 1;
      const id = `node_${nextIdRef.current}`;
      idMap.set(n.id, id);
      return {
        ...toFlowNode({ ...n, id, x: n.x + 30, y: n.y + 30 }, true),
        selected: true,
      };
    });
    const newEdges = clip.edges.map((e) => {
      nextIdRef.current += 1;
      return toFlowEdge({
        ...e,
        id: `edge_${nextIdRef.current}`,
        source: idMap.get(e.source) as string,
        target: idMap.get(e.target) as string,
      });
    });
    clipboardRef.current = {
      nodes: clip.nodes.map((n) => ({ ...n, x: n.x + 30, y: n.y + 30 })),
      edges: clip.edges,
    };
    setNodes((prev) => [
      ...prev.map((n) => ({ ...n, selected: false })),
      ...newNodes,
    ]);
    setEdges((prev) => [...prev, ...newEdges]);
    setSelectedEdgeId(null);
  };

  const duplicateSelectedNode = () => {
    if (copySelection()) pasteClipboard();
  };

  const deleteSelection = () => {
    const ids = new Set(
      nodesRef.current.filter((n) => n.selected).map((n) => n.id)
    );
    if (ids.size === 0) return;
    pushHistory();
    setNodes((prev) => prev.filter((n) => !ids.has(n.id)));
    setEdges((prev) =>
      prev.filter((e) => !ids.has(e.source) && !ids.has(e.target))
    );
    setSelectedId(null);
  };

  const alignSelected = (
    mode: "left" | "center" | "right" | "top" | "middle" | "bottom" | "distH" | "distV"
  ) => {
    const sel = nodesRef.current.filter((n) => n.selected);
    if (sel.length < 2) return;
    pushHistory();
    const dim = (n: Node) => ({
      w: n.measured?.width ?? n.width ?? 160,
      h: n.measured?.height ?? n.height ?? 70,
    });
    const minX = Math.min(...sel.map((n) => n.position.x));
    const maxR = Math.max(...sel.map((n) => n.position.x + dim(n).w));
    const minY = Math.min(...sel.map((n) => n.position.y));
    const maxB = Math.max(...sel.map((n) => n.position.y + dim(n).h));
    const pos = new Map<string, { x: number; y: number }>();

    if (mode === "distH" || mode === "distV") {
      const horiz = mode === "distH";
      const sorted = [...sel].sort((a, b) =>
        horiz ? a.position.x - b.position.x : a.position.y - b.position.y
      );
      const total = sorted.reduce(
        (s, n) => s + (horiz ? dim(n).w : dim(n).h),
        0
      );
      const span = horiz ? maxR - minX : maxB - minY;
      const gap = (span - total) / (sorted.length - 1);
      let cursor = horiz ? minX : minY;
      sorted.forEach((n) => {
        pos.set(
          n.id,
          horiz
            ? { x: cursor, y: n.position.y }
            : { x: n.position.x, y: cursor }
        );
        cursor += (horiz ? dim(n).w : dim(n).h) + gap;
      });
    } else {
      sel.forEach((n) => {
        const { w, h } = dim(n);
        let { x, y } = n.position;
        if (mode === "left") x = minX;
        if (mode === "center") x = (minX + maxR) / 2 - w / 2;
        if (mode === "right") x = maxR - w;
        if (mode === "top") y = minY;
        if (mode === "middle") y = (minY + maxB) / 2 - h / 2;
        if (mode === "bottom") y = maxB - h;
        pos.set(n.id, { x, y });
      });
    }
    setNodes((prev) =>
      prev.map((n) => {
        const p = pos.get(n.id);
        return p ? { ...n, position: p } : n;
      })
    );
  };

  const onCanvasKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (mod && k === "y") {
      e.preventDefault();
      redo();
    } else if (mod && k === "c") {
      e.preventDefault();
      copySelection();
    } else if (mod && k === "v") {
      e.preventDefault();
      pasteClipboard();
    } else if (mod && k === "d") {
      e.preventDefault();
      duplicateSelectedNode();
    } else if (mod && k === "a") {
      e.preventDefault();
      setNodes((prev) => prev.map((n) => ({ ...n, selected: true })));
    }
  };

  const deleteSelectedNode = () => {
    pushHistory();
    if (!selectedId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedId));
    setEdges((prev) =>
      prev.filter((e) => e.source !== selectedId && e.target !== selectedId)
    );
    setSelectedId(null);
  };

  const updateSelectedEdge = (patch: {
    label?: string;
    dashed?: boolean;
    color?: string;
    fontSize?: number;
    thickness?: number;
    startArrow?: boolean;
    endArrow?: boolean;
    edgeType?: "smoothstep" | "default";
  }) => {
    if (!selectedEdgeId) return;
    pushHistory(
      "label" in patch || "fontSize" in patch
        ? `edge:${selectedEdgeId}:${Object.keys(patch).join(",")}`
        : undefined
    );
    setEdges((prev) =>
      prev.map((e) => {
        if (e.id !== selectedEdgeId) return e;
        const curData = e.data as {
          dashed?: boolean;
          color?: string;
          fontSize?: number;
          thickness?: number;
          startArrow?: boolean;
          endArrow?: boolean;
          edgeType?: "smoothstep" | "default";
        };
        const nextLabel =
          patch.label !== undefined
            ? patch.label
            : typeof e.label === "string"
            ? e.label
            : "";
        return toFlowEdge({
          id: e.id,
          source: e.source,
          target: e.target,
          label: nextLabel || undefined,
          dashed: patch.dashed ?? Boolean(curData?.dashed),
          color: patch.color ?? curData?.color ?? "#94a3b8",
          fontSize: patch.fontSize ?? curData?.fontSize,
          thickness: patch.thickness ?? curData?.thickness,
          startArrow: patch.startArrow ?? curData?.startArrow,
          endArrow: patch.endArrow ?? curData?.endArrow,
          edgeType: patch.edgeType ?? curData?.edgeType ?? "smoothstep",
        });
      })
    );
  };

  const deleteSelectedEdge = () => {
    pushHistory();
    if (!selectedEdgeId) return;
    setEdges((prev) => prev.filter((e) => e.id !== selectedEdgeId));
    setSelectedEdgeId(null);
  };

  const filteredPalette = useMemo(() => {
    const q = search.trim().toLowerCase();
    return INFRA_PALETTE.filter((p) => {
      if (vendorTab !== "all" && p.vendor !== vendorTab) return false;
      if (
        catGroup !== "all" &&
        INFRA_CATEGORY_GROUP[p.category ?? "layout"] !== catGroup
      )
        return false;
      if (!q) return true;
      return (
        p.label.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q)
      );
    });
  }, [vendorTab, search, catGroup]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Cloud Infra Diagram Builder
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Simple draw.io-style cloud canvas: add AWS/Azure/GCP icons, Zones, Shapes, Text, &amp; colored arrows, then export PNG or Mermaid.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            aria-label="Load architecture template"
            defaultValue="Enterprise VPC (Draw.io)"
            onChange={(e) => {
              if (e.target.value) loadTemplate(e.target.value);
            }}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 cursor-pointer max-w-full"
          >
            {Object.keys(INFRA_TEMPLATES).map((name) => (
              <option key={name} value={name}>
                Template: {name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowPaletteMobile((v) => !v)}
            className="lg:hidden px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 cursor-pointer whitespace-nowrap"
          >
            {showPaletteMobile ? "Hide Palette" : `Components (${filteredPalette.length})`}
          </button>
          <button
            type="button"
            onClick={() => {
              pushHistory();
              setNodes([]);
              setEdges([]);
              setSelectedId(null);
              setSelectedEdgeId(null);
            }}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-400 cursor-pointer whitespace-nowrap"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left: Cloud Icon Palette */}
        <div
          className={cn(
            "rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 flex-col gap-3 h-[340px] lg:h-[calc(100vh-220px)] lg:min-h-[500px]",
            showPaletteMobile ? "flex" : "hidden lg:flex"
          )}
        >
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
                  "py-1 rounded text-[10px] font-semibold uppercase cursor-pointer border",
                  vendorTab === v
                    ? "bg-zinc-800 text-emerald-300 border-zinc-700"
                    : "bg-zinc-950 text-zinc-300 border-zinc-800/70 hover:bg-zinc-800"
                )}
              >
                {v === "common" ? "K8s" : v}
              </button>
            ))}
          </div>

          <select
            value={catGroup}
            onChange={(e) => setCatGroup(e.target.value)}
            title="Filter by category"
            className="w-full px-2 py-1.5 text-xs rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-200"
          >
            <option value="all">All categories</option>
            {INFRA_CATEGORY_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredPalette.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAddNode(item)}
                className="w-full px-2.5 py-2 rounded-lg border border-zinc-800 bg-zinc-950/70 hover:bg-zinc-800 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CloudServiceIcon
                    id={item.id}
                    vendor={item.vendor}
                    label={item.label}
                    className="w-6 h-6 shrink-0"
                  />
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
        <div className="lg:col-span-3 flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden h-[480px] lg:h-[calc(100vh-220px)] lg:min-h-[500px]">
          <div className="px-3.5 py-2 border-b border-zinc-800 bg-zinc-900/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  addCustomItem("group", "Subnet / Zone", "10.0.1.0/24")
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
              >
                <SquareDashed className="w-3.5 h-3.5 text-sky-400" />
                + Zone
              </button>
              <button
                type="button"
                onClick={() => addCustomItem("text", "Text Annotation")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
              >
                <Type className="w-3.5 h-3.5 text-amber-400" />
                + Text
              </button>
              <button
                type="button"
                onClick={() => addCustomItem("box", "Service Box", "Component")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
              >
                <Square className="w-3 h-3 text-emerald-400" />
                + Box
              </button>
              <button
                type="button"
                onClick={() => addCustomItem("pill", "Endpoint", "HTTPS")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
              >
                <Circle className="w-3 h-3 text-purple-400" />
                + Pill
              </button>
              <button
                type="button"
                onClick={() => addCustomItem("diamond", "Auth Gate?", "Decision")}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
              >
                <Diamond className="w-3 h-3 text-amber-400" />
                + Diamond
              </button>
              {(
                [
                  ["cylinder", "Database", "Data Store", Database, "text-emerald-400"],
                  ["hexagon", "Hexagon", "Service", Hexagon, "text-purple-400"],
                  ["cloud", "Cloud", "Internet", Cloud, "text-sky-400"],
                ] as const
              ).map(([kind, label, sub, Icon, tone]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => addCustomItem(kind, label, sub)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
                >
                  <Icon className={`w-3 h-3 ${tone}`} />+ {label}
                </button>
              ))}
              <input
                ref={imageRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void addImageNode(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => imageRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
                title="Import your own SVG/PNG icon (e.g. official AWS/Azure/GCP icons)"
              >
                <ImagePlus className="w-3 h-3 text-amber-400" />
                My Icon
              </button>
            </div>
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
                onClick={undo}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={redo}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer"
                title="Redo (Ctrl+Y)"
              >
                <Redo2 className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setSnap((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 text-[11px] cursor-pointer whitespace-nowrap",
                  snap ? "bg-zinc-700 text-white" : "bg-zinc-950 text-zinc-300"
                )}
                title="Snap to 10px grid"
              >
                Snap {snap ? "On" : "Off"}
              </button>
              <input
                ref={importRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  void importJson(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-200 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3 h-3" />
                Import
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowExport((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-emerald-300 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  Export
                </button>
                {showExport && (
                  <div className="absolute right-0 top-full mt-1 z-50 w-52 rounded-lg border border-zinc-700 bg-zinc-900 p-1 shadow-xl">
                    {(
                      [
                        ["png", "PNG image (2x)"],
                        ["pngLight", "PNG (white background)"],
                        ["svg", "SVG vector"],
                        ["drawio", "draw.io (.drawio)"],
                        ["json", "JSON (re-importable)"],
                        ["mermaid", "Mermaid (.mmd)"],
                      ] as const
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => runExport(k)}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-left text-[11px] text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                      >
                        <ImageDown className="w-3 h-3 text-emerald-400" />
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            ref={canvasRef}
            tabIndex={0}
            onKeyDown={onCanvasKeyDown}
            className="relative flex-1 bg-zinc-950 outline-none"
          >
            {nodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
                <div className="pointer-events-auto rounded-xl border border-zinc-800 bg-zinc-900/95 px-5 py-4 text-center space-y-2.5 max-w-sm shadow-xl">
                  <p className="text-xs font-semibold text-zinc-200">
                    Canvas is empty
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Add cloud services from the palette, insert shapes above, or load a starter architecture.
                  </p>
                  <button
                    type="button"
                    onClick={() => loadTemplate("Enterprise VPC (Draw.io)")}
                    className="px-3 py-1.5 text-xs rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-medium cursor-pointer"
                  >
                    Load Enterprise VPC Template
                  </button>
                </div>
              </div>
            )}
            <InfraEditContext.Provider value={{ renameNode, pushHistory }}>
            <ReactFlow
              nodes={nodes}
              snapToGrid={snap}
              snapGrid={[10, 10]}
              nodeTypes={nodeTypes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_e, node) => {
                setSelectedId(node.id);
                setSelectedEdgeId(null);
              }}
              onEdgeClick={(_e, edge) => {
                setSelectedEdgeId(edge.id);
                setSelectedId(null);
              }}
              onPaneClick={() => {
                setSelectedId(null);
                setSelectedEdgeId(null);
                canvasRef.current?.focus();
              }}
              onNodeDragStart={() => pushHistory()}
              onBeforeDelete={async () => {
                pushHistory();
                return true;
              }}
              onSelectionChange={onSelectionChange}
              deleteKeyCode={["Backspace", "Delete"]}
              panOnDrag
              panOnScroll
              selectionKeyCode="Shift"
              selectionMode={SelectionMode.Partial}
              multiSelectionKeyCode={["Control", "Meta"]}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background color="#27272a" gap={18} />
              <Controls />
            </ReactFlow>
            </InfraEditContext.Provider>
          </div>

          {selectedCount > 1 && (
            <div className="border-t border-zinc-800 bg-zinc-900/95 px-3.5 py-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-zinc-400 font-medium mr-1">
                {selectedCount} selected
              </span>
              {(
                [
                  ["left", "Left"],
                  ["center", "Center"],
                  ["right", "Right"],
                  ["top", "Top"],
                  ["middle", "Middle"],
                  ["bottom", "Bottom"],
                  ["distH", "Space H"],
                  ["distV", "Space V"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => alignSelected(m)}
                  className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                  title={m.startsWith("dist") ? "Distribute evenly" : `Align ${label}`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={duplicateSelectedNode}
                className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
              >
                Duplicate
              </button>
              <button
                type="button"
                onClick={deleteSelection}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete all
              </button>
            </div>
          )}

          {selectedItem && (
            <div className="border-t border-zinc-800 bg-zinc-900/95 px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
              <input
                type="text"
                value={selectedItem.label}
                onChange={(e) => updateSelectedNode({ label: e.target.value })}
                placeholder="Label / Text"
                className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-100 w-40"
              />
              {selectedItem.nodeKind !== "text" && (
                <input
                  type="text"
                  value={selectedItem.subtitle}
                  onChange={(e) =>
                    updateSelectedNode({ subtitle: e.target.value })
                  }
                  placeholder="Subtitle"
                  className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-300 w-32"
                />
              )}
              {selectedItem.nodeKind === "group" && (
                <>
                  <input
                    type="number"
                    value={selectedItem.width || 240}
                    onChange={(e) =>
                      updateSelectedNode({
                        width: Math.max(120, Number(e.target.value) || 240),
                      })
                    }
                    title="Width (px)"
                    className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 w-16 font-mono"
                  />
                  <input
                    type="number"
                    value={selectedItem.height || 260}
                    onChange={(e) =>
                      updateSelectedNode({
                        height: Math.max(100, Number(e.target.value) || 260),
                      })
                    }
                    title="Height (px)"
                    className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 w-16 font-mono"
                  />
                </>
              )}
              <div className="flex items-center gap-1" title="Text formatting">
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedNode({
                      fontSize: Math.max(7, (selectedItem.fontSize ?? 12) - 1),
                    })
                  }
                  className="px-1.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[10px] text-zinc-300 cursor-pointer"
                  title="Smaller text"
                >
                  A−
                </button>
                <input
                  type="number"
                  min={7}
                  max={72}
                  value={selectedItem.fontSize ?? 12}
                  onChange={(e) =>
                    updateSelectedNode({
                      fontSize: Math.min(72, Math.max(7, Number(e.target.value) || 12)),
                    })
                  }
                  title="Font size (px)"
                  className="px-1 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 w-12 font-mono text-center"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedNode({
                      fontSize: Math.min(72, (selectedItem.fontSize ?? 12) + 1),
                    })
                  }
                  className="px-1.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[12px] text-zinc-300 cursor-pointer"
                  title="Larger text"
                >
                  A+
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedNode({ bold: !selectedItem.bold })}
                  className={cn(
                    "w-6 h-6 rounded-md border border-zinc-800 text-[11px] font-bold cursor-pointer",
                    selectedItem.bold ? "bg-zinc-700 text-white" : "bg-zinc-950 text-zinc-300"
                  )}
                  title="Bold"
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedNode({ italic: !selectedItem.italic })}
                  className={cn(
                    "w-6 h-6 rounded-md border border-zinc-800 text-[11px] italic cursor-pointer",
                    selectedItem.italic ? "bg-zinc-700 text-white" : "bg-zinc-950 text-zinc-300"
                  )}
                  title="Italic"
                >
                  I
                </button>
                {(["left", "center", "right"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => updateSelectedNode({ align: a })}
                    className={cn(
                      "w-6 h-6 rounded-md border border-zinc-800 text-[10px] cursor-pointer",
                      selectedItem.align === a
                        ? "bg-zinc-700 text-white"
                        : "bg-zinc-950 text-zinc-300"
                    )}
                    title={`Align ${a}`}
                  >
                    {a === "left" ? "⇤" : a === "center" ? "↔" : "⇥"}
                  </button>
                ))}
                <input
                  type="color"
                  value={selectedItem.textColor || "#f4f4f5"}
                  onChange={(e) => updateSelectedNode({ textColor: e.target.value })}
                  title="Text color"
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
              {(!selectedItem.nodeKind || selectedItem.nodeKind === "service") && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedNode({ labelBelow: !selectedItem.labelBelow })
                    }
                    className={cn(
                      "px-2 py-1 rounded-md border border-zinc-800 text-[11px] cursor-pointer",
                      selectedItem.labelBelow
                        ? "bg-zinc-700 text-white"
                        : "bg-zinc-950 text-zinc-300"
                    )}
                    title="Draw.io style: big icon with label below"
                  >
                    Label below
                  </button>
                <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                  Icon
                  <input
                    type="range"
                    min={14}
                    max={64}
                    value={selectedItem.iconSize ?? 20}
                    onChange={(e) =>
                      updateSelectedNode({ iconSize: Number(e.target.value) })
                    }
                    className="w-16"
                  />
                </label>
                </>
              )}
              {!selectedItem.labelBelow && selectedItem.nodeKind !== "image" && (
                <>
                  <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                    Fill
                    <input
                      type="color"
                      value={selectedItem.fill || "#18181b"}
                      onChange={(e) => updateSelectedNode({ fill: e.target.value })}
                      title="Fill color"
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-[10px] text-zinc-400">
                    Border
                    <input
                      type="color"
                      value={selectedItem.color || "#38bdf8"}
                      onChange={(e) => updateSelectedNode({ color: e.target.value })}
                      title="Border color"
                      className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                    />
                  </label>
                  <select
                    value={selectedItem.borderStyle ?? "solid"}
                    onChange={(e) =>
                      updateSelectedNode({
                        borderStyle: e.target.value as "solid" | "dashed" | "dotted",
                      })
                    }
                    title="Border style"
                    className="px-1 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 text-[11px]"
                  >
                    <option value="solid">Solid</option>
                    <option value="dashed">Dashed</option>
                    <option value="dotted">Dotted</option>
                  </select>
                  <select
                    value={selectedItem.borderWidth ?? 2}
                    onChange={(e) =>
                      updateSelectedNode({ borderWidth: Number(e.target.value) })
                    }
                    title="Border width"
                    className="px-1 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 text-[11px]"
                  >
                    {[1, 2, 3, 4].map((w) => (
                      <option key={w} value={w}>
                        {w}px
                      </option>
                    ))}
                  </select>
                </>
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedNode({
                      zIndex: (selectedItem.zIndex ?? 0) + 1,
                    })
                  }
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                  title="Bring Forward (Layer Up)"
                >
                  <ArrowUp className="w-3 h-3" />
                  Front
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSelectedNode({
                      zIndex: (selectedItem.zIndex ?? 0) - 1,
                    })
                  }
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-[11px] text-zinc-300 cursor-pointer"
                  title="Send Backward (Layer Down)"
                >
                  <ArrowDown className="w-3 h-3" />
                  Back
                </button>
              </div>
              <button
                type="button"
                onClick={duplicateSelectedNode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                title="Duplicate"
              >
                <Plus className="w-3 h-3" />
                Duplicate
              </button>
              <button
                type="button"
                onClick={deleteSelectedNode}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}

          {selectedEdge && (
            <div className="border-t border-zinc-800 bg-zinc-900/95 px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-400 font-medium">Arrow:</span>
              <input
                type="number"
                min={7}
                max={32}
                value={
                  (selectedEdge.data as { fontSize?: number })?.fontSize ?? 10
                }
                onChange={(e) =>
                  updateSelectedEdge({
                    fontSize: Math.min(32, Math.max(7, Number(e.target.value) || 10)),
                  })
                }
                title="Arrow label font size"
                className="px-1 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 w-12 font-mono text-center"
              />
              <select
                value={
                  (selectedEdge.data as { thickness?: number })?.thickness ?? 1.8
                }
                onChange={(e) =>
                  updateSelectedEdge({ thickness: Number(e.target.value) })
                }
                title="Arrow thickness"
                className="px-1 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-200 text-[11px]"
              >
                <option value={1}>Thin</option>
                <option value={1.8}>Normal</option>
                <option value={3}>Thick</option>
                <option value={4.5}>Heavy</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  updateSelectedEdge({
                    startArrow: !(selectedEdge.data as { startArrow?: boolean })
                      ?.startArrow,
                  })
                }
                className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                title="Toggle arrowhead at the start"
              >
                ◀ Start
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedEdge({
                    endArrow:
                      (selectedEdge.data as { endArrow?: boolean })?.endArrow === false,
                  })
                }
                className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                title="Toggle arrowhead at the end"
              >
                End ▶
              </button>
              <input
                type="text"
                value={
                  typeof selectedEdge.label === "string"
                    ? selectedEdge.label
                    : ""
                }
                onChange={(e) =>
                  updateSelectedEdge({ label: e.target.value })
                }
                placeholder="Label (e.g. HTTPS, TCP 5432)"
                className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-100 w-44"
              />
              <button
                type="button"
                onClick={() =>
                  updateSelectedEdge({
                    dashed: !Boolean(
                      (selectedEdge.data as { dashed?: boolean })?.dashed
                    ),
                  })
                }
                className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-300 cursor-pointer"
              >
                {(selectedEdge.data as { dashed?: boolean })?.dashed
                  ? "Dashed"
                  : "Solid"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const cur =
                    (selectedEdge.data as { edgeType?: "smoothstep" | "default" })
                      ?.edgeType || "smoothstep";
                  updateSelectedEdge({
                    edgeType: cur === "smoothstep" ? "default" : "smoothstep",
                  });
                }}
                className="px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-950 text-zinc-300 cursor-pointer"
              >
                {(selectedEdge.data as { edgeType?: string })?.edgeType ===
                "default"
                  ? "Curved"
                  : "Right-Angle"}
              </button>
              <div className="flex items-center gap-1">
                {EDGE_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => updateSelectedEdge({ color: c.value })}
                    title={c.label}
                    className="w-4 h-4 rounded-full border border-zinc-700 cursor-pointer"
                    style={{ background: c.value }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={deleteSelectedEdge}
                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300 cursor-pointer"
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
