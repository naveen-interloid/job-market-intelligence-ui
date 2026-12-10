import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { levelStyles, statusStyles } from "../styles/StatusStyle";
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

type InspectTab = "Overview" | "Task Execution" | "Logs" | "Metadata";
type GraphDirection = "Horizontal" | "Vertical";
type LogLevel = "INFO" | "WARN" | "ERROR" | "DEBUG";

function getTaskStatus(task: PrefectTaskRun): string {
  return task.state_name ?? task.state_type ?? "Unknown";
}

function getStatusStyle(status: string): string {
  switch (status.toLowerCase()) {
    case "running":
      return statusStyles.Running;
    case "scheduled":
    case "pending":
      return statusStyles.Scheduled;
    case "completed":
    case "succeeded":
      return statusStyles.Completed;
    case "failed":
    case "crashed":
    case "cancelled":
      return statusStyles.Failed;
    default:
      return "border-slate-200 bg-slate-200/20 text-slate-700";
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

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);
}

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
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
    <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white/70 p-4">
      <p className="text-[10px] font-semibold tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-1 truncate font-mono text-sm font-medium text-slate-800">
        {value}
      </p>
    </div>
  );
}

function FlowRunInspect() {
  const { runId = "" } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<InspectTab>("Overview");
  const [direction, setDirection] = useState<GraphDirection>("Horizontal");
  const [zoom, setZoom] = useState(100);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [run, setRun] = useState<PrefectFlowRun | null>(null);
  const [taskRuns, setTaskRuns] = useState<PrefectTaskRun[]>([]);
  const [logs, setLogs] = useState<PrefectLog[]>([]);
  const [loadedRunId, setLoadedRunId] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([
      getPrefectFlowRun(runId),
      getPrefectTaskRunsForFlow(runId),
      getPrefectLogsForFlowRun(runId),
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

  if (isLoading) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-slate-200 bg-white/80 p-8 text-center text-sm text-slate-600"
      >
        Loading flow run details…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white/80 p-8 text-center">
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
      <div className="rounded-2xl border border-slate-200 bg-white/80 p-8 text-center">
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
  const counts = taskRuns.reduce(
    (result, task) => {
      const state = getTaskStatus(task).toLowerCase();
      if (state === "completed" || state === "succeeded") result.succeeded += 1;
      else if (state === "running") result.running += 1;
      else if (state === "failed" || state === "crashed") result.failed += 1;
      else result.pending += 1;
      return result;
    },
    { succeeded: 0, running: 0, failed: 0, pending: 0 },
  );

  return (
    <div className="max-h-[calc(100vh-130px)] space-y-3 overflow-x-hidden overflow-y-auto pb-5 text-slate-800 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/flow-runs")}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-white bg-white/80 px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-white"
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

      <section className="rounded-2xl border border-white/80 bg-white/70 px-4 pt-4 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl sm:px-5">
        <div className="grid grid-cols-2 gap-3 pb-4 sm:grid-cols-3 xl:grid-cols-5">
          <SummaryCard label="START TIME" value={formatTimestamp(startedAt)} />
          <SummaryCard label="DURATION" value={runDuration} />
          <SummaryCard label="WORK POOL" value={run.work_pool_name ?? "—"} />
          <SummaryCard label="TASK RUNS" value={String(taskRuns.length)} />
          <div className="min-w-0 rounded-xl border border-slate-200/80 bg-white/70 p-4">
            <p className="text-[10px] font-semibold tracking-wider text-slate-500">
              STATUS
            </p>
            <span
              role="status"
              data-status={runStatus}
              className={`status-badge mt-1 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyle(runStatus)}`}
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
        <section className="overflow-hidden rounded-2xl border border-white/80 bg-white/75 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="mr-1 text-sm font-semibold text-slate-800">
                Task Run Activity
              </h2>
              {(["Horizontal", "Vertical"] as GraphDirection[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDirection(value)}
                  aria-pressed={direction === value}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    direction === value
                      ? "bg-blue-100 text-blue-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {value}
                </button>
              ))}
              <div className="ml-1 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setZoom((value) => Math.max(70, value - 10))}
                  aria-label="Zoom out"
                  className="rounded-md p-1 text-slate-600 hover:bg-white"
                >
                  <ZoomOut size={14} />
                </button>
                <span className="min-w-10 text-center text-xs text-slate-600">
                  {zoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((value) => Math.min(120, value + 10))}
                  aria-label="Zoom in"
                  className="rounded-md p-1 text-slate-600 hover:bg-white"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-white"
                >
                  <RotateCcw size={13} />
                  Reset
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
              <span>{counts.succeeded} succeeded</span>
              <span>{counts.running} running</span>
              <span>{counts.failed} failed</span>
              <span>{counts.pending} pending/other</span>
            </div>
          </div>
          <div className="h-[440px] overflow-auto p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {taskRuns.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-500">
                No task runs are associated with this flow run.
              </p>
            ) : (
              <div
                className={`flex min-h-full gap-3 ${
                  direction === "Horizontal"
                    ? "w-max flex-row items-center"
                    : "w-full flex-col items-stretch"
                }`}
                style={{ zoom: `${zoom}%` }}
              >
                {taskRuns.map((task, index) => {
                  const status = getTaskStatus(task);
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setSelectedTaskId(task.id);
                        setActiveTab("Task Execution");
                      }}
                      className={`min-w-64 rounded-xl border bg-white p-4 text-left shadow-sm transition hover:border-blue-300 hover:bg-blue-50/50 ${
                        task.id === selectedTaskId
                          ? "border-blue-400 ring-2 ring-blue-100"
                          : "border-slate-200"
                      }`}
                    >
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {task.name}
                      </p>
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                        Task {index + 1} · {task.id}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs ${getStatusStyle(status)}`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                          {status}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatDuration(task.total_run_time)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <footer className="border-t border-slate-200 px-4 py-2.5 text-[11px] text-slate-500">
            {taskRuns.length} task runs · Select a task to inspect its details
          </footer>
        </section>
      )}

      {activeTab === "Task Execution" && (
        <section className="w-full overflow-hidden rounded-2xl border border-white/80 bg-white/50 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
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
                          {formatTimestamp(task.start_time)}
                        </TableCell>
                        <TableCell className="truncate px-2 py-2 text-xs text-slate-600 sm:px-4">
                          {formatDuration(task.total_run_time)}
                        </TableCell>
                        <TableCell className="px-2 py-2 sm:px-4">
                          <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${getStatusStyle(status)}`}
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
        <section className="w-full overflow-hidden rounded-2xl border border-white/80 bg-white/50 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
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
                        {formatTimestamp(log.timestamp)}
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
        <section className="rounded-2xl border border-white/80 bg-white/75 p-4 shadow-sm">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ["Run ID", run.id],
              ["Flow", flowName],
              ["Flow ID", run.flow_id],
              ["Deployment ID", run.deployment_id ?? "—"],
              ["Start time", formatTimestamp(run.start_time)],
              ["Expected start", formatTimestamp(run.expected_start_time)],
              ["End time", formatTimestamp(run.end_time)],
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
                <pre className="whitespace-pre-wrap">
                  {JSON.stringify(run.parameters ?? {}, null, 2)}
                </pre>
              </dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
}

export default FlowRunInspect;
