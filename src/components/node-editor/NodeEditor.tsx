"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  Handle,
  MiniMap,
  Node,
  NodeChange,
  NodeProps,
  NodeTypes,
  Panel,
  Position,
  ReactFlowInstance,
  XYPosition,
  addEdge,
  useEdgesState,
  useNodesState,
} from "reactflow";
import "reactflow/dist/style.css";
import classNames from "classnames";

type NodeKind =
  | "createImage"
  | "combineImages"
  | "gradient"
  | "perlin"
  | "display";

type PipelineNodeData = {
  kind: NodeKind;
  label: string;
  description: string;
  accentFrom: string;
  accentTo: string;
  icon: string;
  preview?: string;
  stats?: string[];
};

const NODE_LIBRARY: Record<NodeKind, Omit<PipelineNodeData, "kind">> = {
  createImage: {
    label: "Create Image",
    description: "Generate a base image using prompts, seeds, and camera hints.",
    accentFrom: "from-emerald-500",
    accentTo: "to-sky-500",
    icon: "🎨",
    preview:
      "linear-gradient(135deg, rgba(56,189,248,0.25) 0%, rgba(16,185,129,0.4) 100%)",
    stats: ["Sampler: Euler A", "Resolution: 1024x1024", "Seed: 384920"],
  },
  combineImages: {
    label: "Combine Images",
    description: "Blend multiple sources with adjustable opacity and masks.",
    accentFrom: "from-violet-500",
    accentTo: "to-fuchsia-500",
    icon: "🧩",
    preview:
      "linear-gradient(135deg, rgba(168,85,247,0.35) 0%, rgba(236,72,153,0.35) 100%)",
    stats: ["Mode: Additive", "Opacity: 72%", "Mask: Feathered"],
  },
  gradient: {
    label: "Add Gradient",
    description:
      "Create smooth color transitions to overlay or drive displacement.",
    accentFrom: "from-amber-500",
    accentTo: "to-rose-500",
    icon: "🌈",
    preview:
      "linear-gradient(135deg, rgba(251,191,36,0.45) 0%, rgba(244,114,182,0.45) 100%)",
    stats: ["Stops: 4", "Direction: 45°", "Blend: Multiply"],
  },
  perlin: {
    label: "Add Perlin Noise",
    description: "Inject procedural texture for depth, clouds, and terrain.",
    accentFrom: "from-cyan-500",
    accentTo: "to-indigo-500",
    icon: "🌫️",
    preview:
      "linear-gradient(135deg, rgba(14,165,233,0.35) 0%, rgba(99,102,241,0.35) 100%)",
    stats: ["Scale: 4.5", "Octaves: 6", "Persistence: 0.42"],
  },
  display: {
    label: "Display Image",
    description:
      "Preview and export the resulting image with framing and tonemapping.",
    accentFrom: "from-slate-500",
    accentTo: "to-slate-700",
    icon: "🖥️",
    preview:
      "linear-gradient(135deg, rgba(148,163,184,0.35) 0%, rgba(71,85,105,0.45) 100%)",
    stats: ["Format: PNG 16-bit", "Tone Map: Filmic", "Sharpen: 8%"],
  },
};

type ContextMenuState =
  | null
  | {
      type: "pane";
      screen: { x: number; y: number };
      flow: XYPosition;
    }
  | {
      type: "node";
      screen: { x: number; y: number };
      nodeId: string;
    }
  | {
      type: "edge";
      screen: { x: number; y: number };
      edgeId: string;
    };

type SelectionState = {
  nodes: Set<string>;
  edges: Set<string>;
};

const INITIAL_NODES: Node<PipelineNodeData>[] = [
  {
    id: "n1",
    type: "pipeline",
    position: { x: -420, y: -60 },
    data: { ...NODE_LIBRARY.createImage, kind: "createImage" },
  },
  {
    id: "n2",
    type: "pipeline",
    position: { x: -120, y: -60 },
    data: { ...NODE_LIBRARY.gradient, kind: "gradient" },
  },
  {
    id: "n3",
    type: "pipeline",
    position: { x: 180, y: -60 },
    data: { ...NODE_LIBRARY.combineImages, kind: "combineImages" },
  },
  {
    id: "n4",
    type: "pipeline",
    position: { x: 480, y: -40 },
    data: { ...NODE_LIBRARY.display, kind: "display" },
  },
];

const INITIAL_EDGES: Edge[] = [
  { id: "e1-2", source: "n1", target: "n2", animated: true },
  { id: "e2-3", source: "n2", target: "n3" },
  { id: "e1-3", source: "n1", target: "n3", label: "overlay" },
  { id: "e3-4", source: "n3", target: "n4" },
];

const PipelineNode = ({ data, selected }: NodeProps<PipelineNodeData>) => {
  return (
    <div
      className={classNames(
        "min-w-[240px] max-w-[280px] rounded-2xl border border-white/10 bg-slate-900/80 shadow-xl backdrop-blur transition-all duration-200",
        selected
          ? "border-emerald-400/80 shadow-emerald-500/30"
          : "shadow-black/40"
      )}
    >
      <div
        className={classNames(
          "flex items-center gap-3 rounded-t-2xl px-4 py-3 text-sm font-semibold uppercase tracking-widest text-white/80",
          "bg-gradient-to-r",
          data.accentFrom,
          data.accentTo
        )}
      >
        <span className="text-lg">{data.icon}</span>
        <span>{data.label}</span>
      </div>
      <div className="space-y-3 px-4 py-4 text-sm text-white/70">
        <p className="leading-relaxed">{data.description}</p>
        {data.preview && (
          <div
            className="h-24 w-full overflow-hidden rounded-xl border border-white/5 shadow-inner"
            style={{ background: data.preview }}
          >
            <div className="h-full w-full bg-gradient-to-br from-white/20 via-transparent to-white/10 mix-blend-overlay" />
          </div>
        )}
        {data.stats && (
          <ul className="grid gap-1.5 text-xs text-white/60">
            {data.stats.map((stat) => (
              <li
                key={stat}
                className="rounded-lg border border-white/5 bg-white/5 px-3 py-1"
              >
                {stat}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex items-center justify-between px-4 pb-4 text-xs uppercase tracking-[0.35em] text-white/40">
        <span>INPUT</span>
        <span>OUTPUT</span>
      </div>
      <Handles />
    </div>
  );
};

const Handles = () => (
  <>
    <div className="absolute left-[-12px] top-1/2 -translate-y-1/2">
      <Handle
        id="a"
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-white/20 !bg-white/80"
      />
    </div>
    <div className="absolute right-[-12px] top-1/2 -translate-y-1/2">
      <Handle
        id="b"
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-white/20 !bg-emerald-400"
      />
    </div>
  </>
);

const nodeTypes: NodeTypes = {
  pipeline: PipelineNode,
};

const contextMenuBase =
  "flex w-56 flex-col gap-1 rounded-2xl border border-white/10 bg-slate-900/95 p-2 text-sm text-white/80 shadow-2xl backdrop-blur";

export function NodeEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<PipelineNodeData>(
    INITIAL_NODES
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(INITIAL_EDGES);
  const [reactFlowInstance, setReactFlowInstance] =
    useState<ReactFlowInstance | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);
  const idRef = useRef(INITIAL_NODES.length + 1);
  const [selection, setSelection] = useState<SelectionState>({
    nodes: new Set(),
    edges: new Set(),
  });

  const libraryEntries = useMemo(() => Object.entries(NODE_LIBRARY), []);

  const addNode = useCallback(
    (kind: NodeKind, position?: XYPosition) => {
      const template = NODE_LIBRARY[kind];
      if (!template) return;

      const basePosition =
        position ??
        (reactFlowInstance
          ? reactFlowInstance.screenToFlowPosition({
              x: window.innerWidth / 2,
              y: window.innerHeight / 2,
            })
          : { x: 0, y: 0 });

      const id = `n${idRef.current++}`;
      const node: Node<PipelineNodeData> = {
        id,
        type: "pipeline",
        position: basePosition,
        data: { ...template, kind },
      };

      setNodes((prev) => [...prev, node]);
      setContextMenu(null);
    },
    [reactFlowInstance, setNodes]
  );

  const deleteNode = useCallback(
    (id: string) => {
      setNodes((prev) => prev.filter((node) => node.id !== id));
      setEdges((prev) =>
        prev.filter((edge) => edge.source !== id && edge.target !== id)
      );
      setContextMenu(null);
    },
    [setEdges, setNodes]
  );

  const duplicateNode = useCallback(
    (id: string) => {
      const original = nodes.find((node) => node.id === id);
      if (!original) return;

      const idNew = `n${idRef.current++}`;
      const offsetPosition = {
        x: original.position.x + 80,
        y: original.position.y + 40,
      };
      const duplicate: Node<PipelineNodeData> = {
        ...original,
        id: idNew,
        position: offsetPosition,
      };

      setNodes((prev) => [...prev, duplicate]);
      setContextMenu(null);
    },
    [nodes, setNodes]
  );

  const deleteEdge = useCallback(
    (id: string) => {
      setEdges((prev) => prev.filter((edge) => edge.id !== id));
      setContextMenu(null);
    },
    [setEdges]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((prev) => addEdge({ ...connection, animated: true }, prev));
    },
    [setEdges]
  );

  const onPaneContextMenu = useCallback(
    (event: ReactMouseEvent) => {
      event.preventDefault();
      if (!reactFlowInstance) return;

      const flow = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      setContextMenu({
        type: "pane",
        screen: { x: event.clientX, y: event.clientY },
        flow,
      });
    },
    [reactFlowInstance]
  );

  const onNodeContextMenu = useCallback(
    (event: ReactMouseEvent, node: Node<PipelineNodeData>) => {
      event.preventDefault();
      setContextMenu({
        type: "node",
        screen: { x: event.clientX, y: event.clientY },
        nodeId: node.id,
      });
    },
    []
  );

  const onEdgeContextMenu = useCallback(
    (event: ReactMouseEvent, edge: Edge) => {
      event.preventDefault();
      setContextMenu({
        type: "edge",
        screen: { x: event.clientX, y: event.clientY },
        edgeId: edge.id,
      });
    },
    []
  );

  const clearContextMenu = useCallback(() => setContextMenu(null), []);

  const handleSelectionChange = useCallback(
    ({
      nodes: pickedNodes,
      edges: pickedEdges,
    }: {
      nodes: Node[];
      edges: Edge[];
    }) => {
      setSelection({
        nodes: new Set(pickedNodes.map((node) => node.id)),
        edges: new Set(pickedEdges.map((edge) => edge.id)),
      });
    },
    []
  );

  const handleDeleteSelection = useCallback(() => {
    if (!selection.nodes.size && !selection.edges.size) return;
    setNodes((prev) => prev.filter((node) => !selection.nodes.has(node.id)));
    setEdges((prev) => prev.filter((edge) => !selection.edges.has(edge.id)));
    setSelection({ nodes: new Set(), edges: new Set() });
  }, [selection, setEdges, setNodes]);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === "Delete" || event.key === "Backspace") {
        handleDeleteSelection();
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [handleDeleteSelection]);

  const onNodesChangeWithCleanup = useCallback(
    (changes: NodeChange[]) => {
      clearContextMenu();
      onNodesChange(changes);
    },
    [clearContextMenu, onNodesChange]
  );

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60 shadow-[0_40px_120px_-30px_rgba(15,23,42,0.8)] backdrop-blur-xl">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChangeWithCleanup}
        onEdgesChange={(changes) => {
          clearContextMenu();
          onEdgesChange(changes);
        }}
        onConnect={onConnect}
        onInit={setReactFlowInstance}
        onPaneClick={clearContextMenu}
        onPaneContextMenu={onPaneContextMenu}
        onNodeContextMenu={onNodeContextMenu}
        onEdgeContextMenu={onEdgeContextMenu}
        fitView
        nodeTypes={nodeTypes}
        className="bg-transparent"
        selectionOnDrag
        onSelectionChange={handleSelectionChange}
        deleteKeyCode={null}
      >
        <Panel
          position="top-center"
          className="pointer-events-auto mt-6 flex items-center gap-3 rounded-full border border-white/10 bg-slate-900/90 px-6 py-3 text-xs font-medium uppercase tracking-[0.25em] text-white/70 shadow-xl backdrop-blur"
        >
          <span className="text-white/50">Add Node</span>
          {libraryEntries.map(([kind, template]) => (
            <button
              key={kind}
              onClick={() => addNode(kind as NodeKind)}
              className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-white/25"
            >
              {template.icon} {template.label}
            </button>
          ))}
          <span className="ml-4 hidden items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-[11px] tracking-[0.2em] text-white/50 lg:flex">
            ⌘ + Scroll to zoom
          </span>
        </Panel>
        <Panel
          position="top-right"
          className="pointer-events-auto mt-6 mr-6 flex items-center gap-3 rounded-full border border-white/10 bg-slate-900/90 px-5 py-2 text-xs text-white/70 shadow-lg backdrop-blur"
        >
          <button
            onClick={() => reactFlowInstance?.fitView({ duration: 400 })}
            className="rounded-full bg-white/10 px-3 py-1 font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-white/25"
          >
            Center View
          </button>
          <button
            onClick={handleDeleteSelection}
            className={classNames(
              "rounded-full px-3 py-1 font-semibold uppercase tracking-[0.2em] transition",
              selection.nodes.size || selection.edges.size
                ? "bg-rose-500/90 text-white hover:bg-rose-400"
                : "bg-white/5 text-white/40 cursor-not-allowed"
            )}
            disabled={!selection.nodes.size && !selection.edges.size}
          >
            Delete
          </button>
        </Panel>
        <Controls
          showInteractive={false}
          className="!bg-slate-900/80 !border !border-white/10 !text-white"
        />
        <MiniMap
          className="!bg-slate-900/80 !border !border-white/10"
          nodeColor={(node) => {
            const template = NODE_LIBRARY[node.data.kind as NodeKind];
            if (!template) return "#38bdf8";
            switch (node.data.kind) {
              case "createImage":
                return "#34d399";
              case "combineImages":
                return "#a855f7";
              case "gradient":
                return "#f97316";
              case "perlin":
                return "#22d3ee";
              case "display":
              default:
                return "#64748b";
            }
          }}
        />
        <Background
          gap={40}
          size={1.4}
          color="rgba(148,163,184,0.25)"
          variant={BackgroundVariant.Dots}
        />
        {contextMenu && (
          <div
            className="pointer-events-none absolute inset-0"
            onContextMenu={(event) => event.preventDefault()}
          >
            <div
              className="pointer-events-auto"
              style={{
                top: contextMenu.screen.y,
                left: contextMenu.screen.x,
                position: "absolute",
              }}
            >
              {contextMenu.type === "pane" && (
                <div className={contextMenuBase}>
                  <div className="px-1 pb-1 text-[11px] uppercase tracking-[0.25em] text-white/40">
                    Create Node
                  </div>
                  {libraryEntries.map(([kind, template]) => (
                    <button
                      key={kind}
                      onClick={() => addNode(kind as NodeKind, contextMenu.flow)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 transition hover:bg-white/10"
                    >
                      <span className="text-base">{template.icon}</span>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                          {template.label}
                        </span>
                        <span className="text-[11px] text-white/40">
                          {template.description}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {contextMenu.type === "node" && (
                <div className={contextMenuBase}>
                  <button
                    onClick={() => duplicateNode(contextMenu.nodeId)}
                    className="rounded-xl px-3 py-2 text-left transition hover:bg-white/10"
                  >
                    Duplicate Node
                  </button>
                  <button
                    onClick={() => deleteNode(contextMenu.nodeId)}
                    className="rounded-xl px-3 py-2 text-left text-rose-400 transition hover:bg-rose-500/20"
                  >
                    Delete Node
                  </button>
                </div>
              )}
              {contextMenu.type === "edge" && (
                <div className={contextMenuBase}>
                  <button
                    onClick={() => deleteEdge(contextMenu.edgeId)}
                    className="rounded-xl px-3 py-2 text-left text-rose-400 transition hover:bg-rose-500/20"
                  >
                    Delete Connection
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </ReactFlow>
    </div>
  );
}
