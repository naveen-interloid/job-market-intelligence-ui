import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "../routerContext";
import { ArrowLeft, RotateCcw, ZoomIn, ZoomOut } from "../components/icons";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import StartupLoader from "../components/StartupLoader";
import { levelStyles } from "../styles/StatusStyle";
import {
  getPrefectFlowRun,
  getPrefectLogsForFlowRun,
  getPrefectTaskRunsForFlow,
} from "../services/prefect";
import type {
  PrefectFlowRun,
  PrefectLog,
  PrefectTaskRun,
} from "../types/prefect";
import {
  formatDuration,
  formatMediumTimestamp,
} from "../utils/formatters";
import {
  getTaskStatus,
  getTaskStatusStyle,
} from "../utils/prefectRuns";

type InspectTab = "Overview" | "Task Execution" | "Logs" | "Metadata";
type GraphDirection = "Horizontal" | "Vertical";
type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";
type GraphPosition = { x: number; y: number };

function getGraphStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case "running":
      return "#3b82f6";
    case "completed":
    case "succeeded":
      return "#10b981";
    case "failed":
    case "crashed":
    case "cancelled":
      return "#ef4444";
    default:
      return "#a855f7";
  }
}

function getGraphProgress(status: string): number {
  switch (status.toLowerCase()) {
    case "completed":
    case "succeeded":
    case "failed":
    case "crashed":
      return 100;
    case "running":
      return 62;
    default:
      return 0;
  }
}

function getGraphMarker(status: string): string {
  switch (status.toLowerCase()) {
    case "running":
      return "▶";
    case "completed":
    case "succeeded":
      return "✓";
    case "failed":
    case "crashed":
    case "cancelled":
      return "×";
    default:
      return "•";
  }
}

function toLogLevel(level: number): LogLevel {
  if (level >= 40) return "ERROR";
  if (level >= 30) return "WARN";
  if (level >= 20) return "INFO";
  return "DEBUG";
}

function LogLevelBadge({ level }: { level: number }) {
  const label = toLogLevel(level);
  return (
    <span
      data-status={label}
      className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${levelStyles[label]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function getRunDuration(run: PrefectFlowRun): string {
  if (run.total_run_time > 0) return formatDuration(run.total_run_time);

  if (run.start_time && run.end_time) {
    const elapsed =
      (new Date(run.end_time).getTime() - new Date(run.start_time).getTime()) /
      1000;
    return formatDuration(elapsed);
  }

  return "—";
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card p-4">
      <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 truncate font-mono text-sm font-medium text-foreground">
        {value}
      </p>
    </div>
  );
}

const GRAPH_NODE_WIDTH = 228;
const GRAPH_NODE_HEIGHT = 112;
const VERTICAL_NODE_SPACING = 140;

type TaskCounts = {
  succeeded: number;
  running: number;
  failed: number;
  pending: number;
};

const PipelineActivityGraph = memo(function PipelineActivityGraph({
  taskRuns,
  counts,
  selectedTaskId,
  onSelectTask,
}: {
  taskRuns: PrefectTaskRun[];
  counts: TaskCounts;
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
}) {
  const [direction, setDirection] = useState<GraphDirection>("Horizontal");
  const [zoom, setZoom] = useState(100);
  const [nodePositions, setNodePositions] = useState<
    Record<string, GraphPosition>
  >({});
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [isPanningCanvas, setIsPanningCanvas] = useState(false);

  const draggingNode = useRef<{
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const pendingDragUpdate = useRef<{
    key: string;
    position: GraphPosition;
  } | null>(null);
  const dragRafId = useRef<number | null>(null);
  const panningCanvas = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    element: HTMLDivElement;
  } | null>(null);
  const ignoreNextGraphClick = useRef(false);

  useEffect(() => {
    return () => {
      if (dragRafId.current !== null) {
        window.cancelAnimationFrame(dragRafId.current);
      }
    };
  }, []);

  const graphWidth =
    direction === "Horizontal"
      ? Math.max(1200, taskRuns.length * 276 + 32)
      : 650;
  const graphHeight =
    direction === "Vertical"
      ? Math.max(840, taskRuns.length * VERTICAL_NODE_SPACING + 56)
      : 350;
  const zoomScale = zoom / 100;

  const positionedTasks = useMemo(
    () =>
      taskRuns.map((task, index) => {
        const savedPosition = nodePositions[`${direction}:${task.id}`];
        return {
          task,
          x:
            savedPosition?.x ??
            (direction === "Horizontal"
              ? 28 + index * 276
              : (graphWidth - GRAPH_NODE_WIDTH) / 2),
          y:
            savedPosition?.y ??
            (direction === "Horizontal"
              ? 132
              : 28 + index * VERTICAL_NODE_SPACING),
        };
      }),
    [direction, graphWidth, nodePositions, taskRuns],
  );

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-1 text-sm font-semibold text-foreground">
            Pipeline Activity Graph
          </h2>
          {(["Horizontal", "Vertical"] as GraphDirection[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setDirection(value)}
              aria-pressed={direction === value}
              title={`${value} workflow layout`}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                direction === value
                  ? "bg-accent font-semibold text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {value}
            </button>
          ))}
          <div
            className="ml-1 flex items-center gap-1 rounded-lg bg-muted p-1"
            role="group"
            aria-label="Graph zoom"
          >
            <button
              type="button"
              onClick={() => setZoom((value) => Math.max(70, value - 10))}
              aria-label="Zoom out"
              title="Zoom out"
              className="rounded-md p-1 text-muted-foreground transition hover:bg-card hover:text-foreground"
            >
              <ZoomOut size={14} />
            </button>
            <span className="min-w-10 text-center text-[11px] font-semibold tabular-nums text-muted-foreground">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((value) => Math.min(120, value + 10))}
              aria-label="Zoom in"
              title="Zoom in"
              className="rounded-md p-1 text-muted-foreground transition hover:bg-card hover:text-foreground"
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                const positionPrefix = `${direction}:`;
                setNodePositions((positions) =>
                  Object.fromEntries(
                    Object.entries(positions).filter(
                      ([key]) => !key.startsWith(positionPrefix),
                    ),
                  ),
                );
                setZoom(100);
              }}
              title="Reset graph layout and zoom"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground transition hover:bg-card hover:text-foreground"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {[
            ["#10b981", `${counts.succeeded} succeeded`],
            ["#3b82f6", `${counts.running} running`],
            ["#ef4444", `${counts.failed} failed`],
            ["#a855f7", `${counts.pending} pending/other`],
          ].map(([color, label]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div
        className={`min-h-[220px] flex-1 overflow-auto p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          isPanningCanvas ? "cursor-grabbing" : "cursor-grab"
        }`}
        onPointerDown={(event) => {
          if (
            event.button !== 0 ||
            (event.target instanceof Element && event.target.closest("button"))
          ) {
            return;
          }
          const element = event.currentTarget;
          element.setPointerCapture(event.pointerId);
          panningCanvas.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            scrollLeft: element.scrollLeft,
            scrollTop: element.scrollTop,
            element,
          };
          setIsPanningCanvas(true);
          event.preventDefault();
        }}
        onPointerMove={(event) => {
          const pan = panningCanvas.current;
          if (!pan || pan.pointerId !== event.pointerId) return;
          pan.element.scrollLeft = pan.scrollLeft - (event.clientX - pan.startX);
          pan.element.scrollTop = pan.scrollTop - (event.clientY - pan.startY);
        }}
        onPointerUp={(event) => {
          if (panningCanvas.current?.pointerId !== event.pointerId) return;
          panningCanvas.current = null;
          setIsPanningCanvas(false);
        }}
        onPointerCancel={(event) => {
          if (panningCanvas.current?.pointerId !== event.pointerId) return;
          panningCanvas.current = null;
          setIsPanningCanvas(false);
        }}
        style={{
          backgroundColor: "var(--background)",
          backgroundImage:
            "radial-gradient(var(--border) 1px, transparent 1px), linear-gradient(to right, var(--border) 0.5px, transparent 0.5px), linear-gradient(to bottom, var(--border) 0.5px, transparent 0.5px)",
          backgroundSize: "20px 20px, 100px 100px, 100px 100px",
        }}
      >
        {taskRuns.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No task runs are associated with this flow run.
          </p>
        ) : (
          <div
            style={{
              width: graphWidth * zoomScale,
              height: graphHeight * zoomScale,
              marginInline: direction === "Vertical" ? "auto" : undefined,
            }}
          >
            <div
              role="group"
              aria-label="Task run workflow graph"
              className="relative origin-top-left"
              style={{
                width: graphWidth,
                height: graphHeight,
                transform: `scale(${zoomScale})`,
              }}
            >
              <svg
                className="pointer-events-none absolute inset-0 overflow-visible"
                width={graphWidth}
                height={graphHeight}
                viewBox={`0 0 ${graphWidth} ${graphHeight}`}
                aria-hidden="true"
              >
                {positionedTasks.slice(1).map((position, index) => {
                  const previous = positionedTasks[index];
                  const x1 =
                    direction === "Horizontal"
                      ? previous.x + GRAPH_NODE_WIDTH
                      : previous.x + GRAPH_NODE_WIDTH / 2;
                  const y1 =
                    direction === "Horizontal"
                      ? previous.y + GRAPH_NODE_HEIGHT / 2
                      : previous.y + GRAPH_NODE_HEIGHT;
                  const x2 =
                    direction === "Horizontal"
                      ? position.x
                      : position.x + GRAPH_NODE_WIDTH / 2;
                  const y2 =
                    direction === "Horizontal"
                      ? position.y + GRAPH_NODE_HEIGHT / 2
                      : position.y;
                  const color = getGraphStatusColor(
                    getTaskStatus(position.task),
                  );
                  const horizontalSign = Math.sign(x2 - x1) || 1;
                  const verticalSign = Math.sign(y2 - y1) || 1;
                  const controlDistance =
                    direction === "Horizontal"
                      ? Math.max(24, Math.abs(x2 - x1) * 0.45)
                      : Math.max(24, Math.abs(y2 - y1) * 0.45);
                  const path =
                    direction === "Horizontal"
                      ? `M ${x1} ${y1} C ${x1 + horizontalSign * controlDistance} ${y1}, ${x2 - horizontalSign * controlDistance} ${y2}, ${x2} ${y2}`
                      : `M ${x1} ${y1} C ${x1} ${y1 + verticalSign * controlDistance}, ${x2} ${y2 - verticalSign * controlDistance}, ${x2} ${y2}`;
                  const arrow =
                    direction === "Horizontal"
                      ? horizontalSign > 0
                        ? `M ${x2 - 7} ${y2 - 4} L ${x2} ${y2} L ${x2 - 7} ${y2 + 4}`
                        : `M ${x2 + 7} ${y2 - 4} L ${x2} ${y2} L ${x2 + 7} ${y2 + 4}`
                      : verticalSign > 0
                        ? `M ${x2 - 4} ${y2 - 7} L ${x2} ${y2} L ${x2 + 4} ${y2 - 7}`
                        : `M ${x2 - 4} ${y2 + 7} L ${x2} ${y2} L ${x2 + 4} ${y2 + 7}`;

                  return (
                    <g key={`${previous.task.id}:${position.task.id}`}>
                      <path
                        d={path}
                        fill="none"
                        stroke={color}
                        strokeOpacity="0.82"
                        strokeWidth="2"
                      />
                      <path
                        d={arrow}
                        fill="none"
                        stroke={color}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={(x1 + x2) / 2}
                        cy={(y1 + y2) / 2}
                        r="8"
                        fill="white"
                        stroke="var(--border)"
                      />
                      <text
                        x={(x1 + x2) / 2}
                        y={(y1 + y2) / 2}
                        dominantBaseline="central"
                        textAnchor="middle"
                        fill={color}
                        fontSize="9"
                        fontWeight="700"
                      >
                        {getGraphMarker(getTaskStatus(position.task))}
                      </text>
                    </g>
                  );
                })}
              </svg>
              {positionedTasks.map(({ task, x, y }, index) => {
                const status = getTaskStatus(task);
                const color = getGraphStatusColor(status);
                const tooltipAbove = y > graphHeight / 2;
                const duration = formatDuration(task.total_run_time);
                const showTooltip =
                  hoveredTaskId === task.id && draggingTaskId !== task.id;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onMouseEnter={() => setHoveredTaskId(task.id)}
                    onMouseLeave={() =>
                      setHoveredTaskId((current) =>
                        current === task.id ? null : current,
                      )
                    }
                    onFocus={() => setHoveredTaskId(task.id)}
                    onBlur={() =>
                      setHoveredTaskId((current) =>
                        current === task.id ? null : current,
                      )
                    }
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setDraggingTaskId(task.id);
                      draggingNode.current = {
                        id: task.id,
                        pointerId: event.pointerId,
                        startX: event.clientX,
                        startY: event.clientY,
                        originX: x,
                        originY: y,
                        moved: false,
                      };
                    }}
                    onPointerMove={(event) => {
                      const drag = draggingNode.current;
                      if (
                        !drag ||
                        drag.id !== task.id ||
                        drag.pointerId !== event.pointerId
                      ) {
                        return;
                      }
                      const deltaX = (event.clientX - drag.startX) / zoomScale;
                      const deltaY = (event.clientY - drag.startY) / zoomScale;
                      if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
                        drag.moved = true;
                      }
                      pendingDragUpdate.current = {
                        key: `${direction}:${task.id}`,
                        position: {
                          x: Math.min(
                            graphWidth - GRAPH_NODE_WIDTH,
                            Math.max(0, drag.originX + deltaX),
                          ),
                          y: Math.min(
                            graphHeight - GRAPH_NODE_HEIGHT,
                            Math.max(0, drag.originY + deltaY),
                          ),
                        },
                      };
                      if (dragRafId.current === null) {
                        dragRafId.current = window.requestAnimationFrame(() => {
                          dragRafId.current = null;
                          const update = pendingDragUpdate.current;
                          if (!update) return;
                          pendingDragUpdate.current = null;
                          setNodePositions((positions) => ({
                            ...positions,
                            [update.key]: update.position,
                          }));
                        });
                      }
                    }}
                    onPointerUp={(event) => {
                      const drag = draggingNode.current;
                      if (!drag || drag.pointerId !== event.pointerId) return;
                      if (dragRafId.current !== null) {
                        window.cancelAnimationFrame(dragRafId.current);
                        dragRafId.current = null;
                      }
                      const pending = pendingDragUpdate.current;
                      if (pending) {
                        pendingDragUpdate.current = null;
                        setNodePositions((positions) => ({
                          ...positions,
                          [pending.key]: pending.position,
                        }));
                      }
                      ignoreNextGraphClick.current = drag.moved;
                      draggingNode.current = null;
                      setDraggingTaskId(null);
                    }}
                    onPointerCancel={() => {
                      if (dragRafId.current !== null) {
                        window.cancelAnimationFrame(dragRafId.current);
                        dragRafId.current = null;
                      }
                      pendingDragUpdate.current = null;
                      draggingNode.current = null;
                      setDraggingTaskId(null);
                    }}
                    onClick={() => {
                      if (ignoreNextGraphClick.current) {
                        ignoreNextGraphClick.current = false;
                        return;
                      }
                      onSelectTask(task.id);
                    }}
                    aria-label={`${task.name}, ${status}, ${duration}. Drag to move.`}
                    title={`${task.name} · ${status} · ${duration} · Drag to move`}
                    className={`group absolute z-[1] flex h-[112px] w-[228px] touch-none ${
                      draggingTaskId === task.id
                        ? "cursor-grabbing"
                        : "cursor-grab"
                    } flex-col justify-center overflow-visible rounded-[14px] border border-border border-t-[3px] bg-card px-3 py-2.5 text-left shadow-sm transition-[box-shadow,border-color] duration-150 hover:z-10 hover:border-border hover:shadow-md active:z-20 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-blue-900/40 ${
                      task.id === selectedTaskId
                        ? "z-[2] ring-2 ring-blue-500"
                        : ""
                    }`}
                    style={{
                      left: x,
                      top: y,
                      borderTopColor: color,
                    }}
                  >
                    <span
                      className={`absolute h-[9px] w-[9px] rounded-full border-2 border-card bg-card ${
                        direction === "Horizontal"
                          ? "-left-[5px] top-1/2 -translate-y-1/2"
                          : "left-1/2 -top-[5px] -translate-x-1/2"
                      }`}
                      style={{ boxShadow: `0 0 0 1px ${color}` }}
                      aria-hidden="true"
                    />
                    <span
                      className={`absolute h-[9px] w-[9px] rounded-full border-2 border-card bg-card ${
                        direction === "Horizontal"
                          ? "-right-[5px] top-1/2 -translate-y-1/2"
                          : "-bottom-[5px] left-1/2 -translate-x-1/2"
                      }`}
                      style={{ boxShadow: `0 0 0 1px ${color}` }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold text-foreground">
                      {task.name}
                    </span>
                    <span className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">
                      Task {index + 1} · {task.id}
                    </span>
                    <span className="mt-2 flex items-center justify-between gap-2">
                      <span
                        data-status={status}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium ${getTaskStatusStyle(status)}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {status}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {duration}
                      </span>
                    </span>
                    <span className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full transition-[width]"
                        style={{
                          width: `${getGraphProgress(status)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </span>
                    {showTooltip && (
                      <span
                        className={`pointer-events-none absolute ${
                          tooltipAbove
                            ? "bottom-[calc(100%+10px)]"
                            : "top-[calc(100%+10px)]"
                        } left-1/2 z-30 w-64 -translate-x-1/2 rounded-xl border border-border bg-card p-3 text-left shadow-sm`}
                      >
                        <span className="flex items-start justify-between gap-2 border-b border-border pb-2">
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold text-foreground">
                              {task.name}
                            </span>
                            <span className="mt-0.5 block truncate font-mono text-[10px] text-muted-foreground">
                              {task.id}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${getTaskStatusStyle(status)}`}
                          >
                            {status}
                          </span>
                        </span>
                        <span className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
                          <span>
                            <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Duration
                            </span>
                            <span className="block text-[11px] font-medium text-foreground">
                              {duration}
                            </span>
                          </span>
                          <span>
                            <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Retries
                            </span>
                            <span className="block text-[11px] font-medium text-foreground">
                              {Math.max(task.run_count - 1, 0)}
                            </span>
                          </span>
                          <span className="col-span-2 min-w-0">
                            <span className="block text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Started
                            </span>
                            <span className="block truncate text-[11px] font-medium text-foreground">
                              {formatMediumTimestamp(task.start_time)}
                            </span>
                          </span>
                        </span>
                        <span className="mt-2 block border-t border-border pt-2 text-[10px] text-muted-foreground">
                          Drag to reposition · Click to inspect
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-2.5 text-[11px] text-muted-foreground">
        <span>{taskRuns.length} activities · Drag nodes to move them</span>
        <span>
          {selectedTaskId
            ? "Selected activity highlighted"
            : "Select an activity to open task execution details"}
        </span>
      </footer>
    </section>
  );
});

function FlowRunInspect() {
  const { runId = "" } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<InspectTab>("Overview");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [run, setRun] = useState<PrefectFlowRun | null>(null);
  const [taskRuns, setTaskRuns] = useState<PrefectTaskRun[]>([]);
  const [logs, setLogs] = useState<PrefectLog[]>([]);
  const [loadedRunId, setLoadedRunId] = useState("");
  const [loadingMessage, setLoadingMessage] = useState(
    "Loading flow run details...",
  );
  const [loadingMessageRunId, setLoadingMessageRunId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let completedResources = 0;

    const trackProgress = <T,>(request: Promise<T>) =>
      request.then((result) => {
        completedResources += 1;
        if (active && completedResources < 3) {
          setLoadingMessageRunId(runId);
          setLoadingMessage(
            completedResources === 1
              ? "Flow run loaded. Loading task runs and logs..."
              : "Task runs loaded. Loading execution logs...",
          );
        }
        return result;
      });

    Promise.all([
      trackProgress(getPrefectFlowRun(runId)),
      trackProgress(getPrefectTaskRunsForFlow(runId)),
      trackProgress(getPrefectLogsForFlowRun(runId)),
    ])
      .then(([flowRun, flowRunTasks, flowRunLogs]) => {
        if (!active) return;
        setRun(flowRun);
        setTaskRuns(flowRunTasks);
        setLogs(flowRunLogs);
        setError(null);
        setLoadedRunId(runId);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load flow run details.",
        );
        setLoadedRunId(runId);
      });

    return () => {
      active = false;
    };
  }, [runId]);

  const isLoading = loadedRunId !== runId;
  const displayedLoadingMessage =
    loadingMessageRunId === runId
      ? loadingMessage
      : "Loading flow run details...";

  const counts = useMemo(
    () =>
      taskRuns.reduce(
        (result, task) => {
          const state = getTaskStatus(task).toLowerCase();
          if (state === "completed" || state === "succeeded")
            result.succeeded += 1;
          else if (state === "running") result.running += 1;
          else if (state === "failed" || state === "crashed")
            result.failed += 1;
          else result.pending += 1;
          return result;
        },
        { succeeded: 0, running: 0, failed: 0, pending: 0 },
      ),
    [taskRuns],
  );
  const parametersJson = useMemo(
    () => JSON.stringify(run?.parameters ?? {}, null, 2),
    [run?.parameters],
  );

  if (isLoading) {
    return <StartupLoader overlay message={displayedLoadingMessage} />;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
        <button
          type="button"
          onClick={() => navigate("/flow-runs")}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Back to Flow Runs
        </button>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-slate-800">
          Flow run not found
        </h1>
        <button
          type="button"
          onClick={() => navigate("/flow-runs")}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Back to Flow Runs
        </button>
      </div>
    );
  }

  const tabs: InspectTab[] = ["Overview", "Task Execution", "Logs", "Metadata"];
  const flowName = run.flow_name ?? run.name;
  const runStatus = run.state_name ?? run.state_type ?? "Unknown";
  const startedAt = run.start_time ?? run.expected_start_time ?? run.created;
  const runDuration = getRunDuration(run);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden pb-2 text-slate-800">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/flow-runs")}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {flowName}
            </h1>
            <p className="truncate font-mono text-xs text-slate-500">{run.id}</p>
          </div>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white px-4 pt-4 shadow-sm sm:px-5">
        <div className="grid grid-cols-2 gap-3 pb-4 sm:grid-cols-3 xl:grid-cols-5">
          <SummaryCard
            label="START TIME"
            value={formatMediumTimestamp(startedAt)}
          />
          <SummaryCard label="DURATION" value={runDuration} />
          <SummaryCard label="WORK POOL" value={run.work_pool_name ?? "—"} />
          <SummaryCard label="TASK RUNS" value={String(taskRuns.length)} />
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500">
              STATUS
            </p>
            <span
              role="status"
              data-status={runStatus}
              className={`status-badge mt-1 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${getTaskStatusStyle(runStatus)}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {runStatus}
            </span>
          </div>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto border-b border-slate-200"
          aria-label="Flow run details"
        >
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              aria-current={activeTab === tab ? "page" : undefined}
              className={`shrink-0 rounded-t-lg px-4 py-2.5 text-xs font-medium transition ${
                activeTab === tab
                  ? "border-b-2 border-blue-500 bg-blue-50 text-blue-600"
                  : "text-slate-600 hover:bg-slate-200 hover:text-slate-900"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </section>

      {activeTab === "Overview" && (
        <PipelineActivityGraph
          taskRuns={taskRuns}
          counts={counts}
          selectedTaskId={selectedTaskId}
          onSelectTask={(taskId) => {
            setSelectedTaskId(taskId);
            setActiveTab("Task Execution");
          }}
        />
      )}

      {activeTab === "Task Execution" && (
        <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="max-h-[650px] overflow-auto">
            <Table className="w-full table-fixed max-md:min-w-[760px]">
              <TableHeader>
                <TableRow className="h-10 hover:bg-transparent">
                  {["Task Name", "Task ID", "Start Time", "Duration", "Status", "Retries"].map(
                    (heading) => (
                      <TableHead
                        key={heading}
                        className="sticky top-0 z-10 h-10 bg-slate-200 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:px-4"
                      >
                        {heading}
                      </TableHead>
                    ),
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {taskRuns.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-40 text-center text-sm text-slate-500"
                    >
                      No task runs found for this flow run.
                    </TableCell>
                  </TableRow>
                ) : (
                  taskRuns.map((task) => {
                    const status = getTaskStatus(task);
                    return (
                      <TableRow
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`cursor-pointer border-b border-slate-300/30 transition-colors hover:bg-[#e8f0fd] ${
                          selectedTaskId === task.id ? "bg-blue-50" : ""
                        }`}
                      >
                        <TableCell className="truncate px-2 py-3 font-semibold text-slate-700 sm:px-4">
                          {task.name}
                        </TableCell>
                        <TableCell className="truncate px-2 py-2 font-mono text-xs text-slate-600 sm:px-4">
                          {task.id}
                        </TableCell>
                        <TableCell className="truncate px-2 py-2 text-xs text-slate-600 sm:px-4">
                          {formatMediumTimestamp(task.start_time)}
                        </TableCell>
                        <TableCell className="truncate px-2 py-2 text-xs text-slate-600 sm:px-4">
                          {formatDuration(task.total_run_time)}
                        </TableCell>
                        <TableCell className="px-2 py-2 sm:px-4">
                          <span
                            data-status={status}
                            className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${getTaskStatusStyle(status)}`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                            {status}
                          </span>
                        </TableCell>
                        <TableCell className="px-2 py-2 text-xs text-slate-600 sm:px-4">
                          {Math.max(task.run_count - 1, 0)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </section>
      )}

      {activeTab === "Logs" && (
        <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="max-h-[650px] overflow-auto">
            <Table className="w-full table-fixed max-md:min-w-[680px]">
              <TableHeader>
                <TableRow className="h-10 hover:bg-transparent">
                  {["Timestamp", "Level", "Logger", "Message"].map((heading) => (
                    <TableHead
                      key={heading}
                      className="sticky top-0 z-10 h-10 bg-slate-200 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:px-4"
                    >
                      {heading}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-40 text-center text-sm text-slate-500"
                    >
                      No logs found for this flow run.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="border-b border-slate-300/30 transition-colors hover:bg-[#e8f0fd]"
                    >
                      <TableCell className="truncate px-2 py-2 text-xs text-slate-600 sm:px-4">
                        {formatMediumTimestamp(log.timestamp)}
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <LogLevelBadge level={log.level} />
                      </TableCell>
                      <TableCell className="truncate px-2 py-2 text-xs font-semibold text-slate-700 sm:px-4">
                        {log.name}
                      </TableCell>
                      <TableCell
                        className="truncate px-2 py-2 text-xs text-slate-600 sm:px-4"
                        title={log.message}
                      >
                        {log.message}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <p className="px-4 py-2.5 text-xs text-slate-500">
            Showing up to {logs.length} log entries for this run
          </p>
        </section>
      )}

      {activeTab === "Metadata" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ["Run ID", run.id],
              ["Flow", flowName],
              ["Flow ID", run.flow_id],
              ["Deployment ID", run.deployment_id ?? "—"],
              ["Start time", formatMediumTimestamp(run.start_time)],
              ["Expected start", formatMediumTimestamp(run.expected_start_time)],
              ["End time", formatMediumTimestamp(run.end_time)],
              ["Duration", runDuration],
              ["State", runStatus],
              ["Work pool", run.work_pool_name ?? "—"],
              [
                "Triggered by",
                run.created_by?.display_value ?? run.created_by?.type ?? "—",
              ],
              ["Tags", run.tags?.join(", ") || "—"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="mt-1 break-all font-mono text-sm text-slate-800">
                  {value}
                </dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">Parameters</dt>
              <dd className="mt-1 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-800">
                <pre className="whitespace-pre-wrap">{parametersJson}</pre>
              </dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
}

export default FlowRunInspect;
