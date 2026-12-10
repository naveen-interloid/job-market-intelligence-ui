import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { flowRunData } from "../data/flowRuns";
import { statusStyles } from "../styles/StatusStyle";
import { getPrefectTaskRuns } from "../services/prefect";
import type { PrefectTaskRun } from "../types/prefect";

const PAGE_SIZE = 100;

function formatTimestamp(value: string | null): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  if (seconds < 60) return `${seconds.toFixed(1)} s`;

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
}

function getTaskStatus(task: PrefectTaskRun): string {
  if (task.state_name) return task.state_name;
  if (task.state_type) {
    return task.state_type.charAt(0) + task.state_type.slice(1).toLowerCase();
  }
  return "Unknown";
}

function TaskStatusBadge({ status }: { status: string }) {
  const statusKey = status.toLowerCase();
  const style =
    statusKey === "running"
      ? statusStyles.Running
      : statusKey === "completed"
        ? statusStyles.Completed
        : statusKey === "scheduled" || statusKey === "pending"
          ? statusStyles.Scheduled
          : statusKey === "failed" ||
              statusKey === "crashed" ||
              statusKey === "cancelled"
            ? statusStyles.Failed
            : "border-slate-200 bg-slate-200/20 text-slate-700";

  return (
    <span
      data-status={status}
      className={`status-badge inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

function TaskRuns() {
  const navigate = useNavigate();
  const [taskRuns, setTaskRuns] = useState<PrefectTaskRun[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [flowFilter, setFlowFilter] = useState("All");

  useEffect(() => {
    let active = true;

    getPrefectTaskRuns(offset, PAGE_SIZE)
      .then(({ taskRuns: records, hasMore: moreAvailable }) => {
        if (!active) return;
        setTaskRuns(records);
        setHasMore(moreAvailable);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load task runs.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [offset]);

  const flowNames = [
    ...new Set(
      taskRuns
        .map((task) => task.flow_name)
        .filter((name): name is string => name !== null),
    ),
  ];
  const hasActiveFilters = search.trim().length > 0 || flowFilter !== "All";

  const filteredTaskRuns = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return taskRuns.filter((task) => {
      const taskStatus = getTaskStatus(task);
      const matchesSearch =
        !normalizedSearch ||
        task.name.toLowerCase().includes(normalizedSearch) ||
        (task.flow_name ?? "").toLowerCase().includes(normalizedSearch) ||
        task.id.toLowerCase().includes(normalizedSearch) ||
        (task.flow_run_id ?? "").toLowerCase().includes(normalizedSearch) ||
        taskStatus.toLowerCase().includes(normalizedSearch);
      const matchesFlow =
        flowFilter === "All" || task.flow_name === flowFilter;

      return matchesSearch && matchesFlow;
    });
  }, [flowFilter, search, taskRuns]);

  const openFlowRun = (flowRunId: string | null) => {
    if (
      flowRunId &&
      flowRunData.some((run) => run.runId === flowRunId)
    ) {
      navigate(`/flow-runs/${encodeURIComponent(flowRunId)}`);
    }
  };

  const headings = [
    "Task Name",
    "Flow",
    "Task ID",
    "Start Time",
    "Duration",
    "Status",
    "Retries",
  ];

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="shrink-0 px-2 py-2">
        <h2 className="text-2xl font-semibold text-slate-900">Task Runs</h2>
        <p className="mt-1 text-sm text-slate-500">
          Review task executions, their parent flows, and their current status.
        </p>
      </div>

      <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search tasks, or task IDs..."
          aria-label="Search tasks, or task IDs"
          className="h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white/80 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-64"
        />

        <Select
          value={flowFilter}
          onValueChange={(value) => {
            if (value) setFlowFilter(value);
          }}
        >
          <SelectTrigger
            aria-label="Filter by flow"
            className="h-10 w-full rounded-xl border-slate-200 bg-white/80 px-3 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-56 [&_svg]:ml-1"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            side="bottom"
            alignItemWithTrigger={false}
            collisionAvoidance={{ side: "none" }}
            className="rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
          >
            <SelectItem value="All" className="rounded-xl">
              All flows
            </SelectItem>
            {flowNames.map((flowName) => (
              <SelectItem key={flowName} value={flowName} className="rounded-xl">
                {flowName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <button
          type="button"
          disabled={!hasActiveFilters}
          onClick={() => {
            setSearch("");
            setFlowFilter("All");
          }}
          className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-100 sm:w-auto ${
            hasActiveFilters
              ? "cursor-pointer border-slate-200 bg-white/80 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              : "cursor-not-allowed border-slate-200/60 bg-slate-100/60 text-slate-400 opacity-60"
          }`}
          aria-label="Clear all filters"
          title="Clear all filters"
        >
          <RotateCcw size={16} aria-hidden="true" />
          <span>Clear filters</span>
        </button>
      </div>

      <section className="h-[620px] [&>div>div]:overflow-x-clip max-md:[&>div>div]:overflow-x-visible h-[500px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] w-full shrink-0 overflow-hidden rounded-2xl border border-white/80 bg-white/50 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
        <div className="h-[full] overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Table className="w-full table-fixed max-md:min-w-[900px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {headings.map((heading) => (
                  <TableHead
                    key={heading}
                    className="sticky top-0 z-10 h-10 bg-slate-200 px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 backdrop-blur-md sm:px-4"
                  >
                    {heading}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={headings.length}
                    className="h-40 text-center text-sm text-slate-500"
                    role="status"
                  >
                    Loading task runs…
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={headings.length}
                    className="h-40 text-center text-sm text-red-600"
                    role="alert"
                  >
                    {error}
                  </TableCell>
                </TableRow>
              ) : filteredTaskRuns.length > 0 ? (
                filteredTaskRuns.map((task) => {
                  const status = getTaskStatus(task);
                  const startTime = formatTimestamp(task.start_time);
                  const duration = formatDuration(task.total_run_time);

                  return (
                    <TableRow
                      key={task.id}
                      onClick={() => openFlowRun(task.flow_run_id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openFlowRun(task.flow_run_id);
                        }
                      }}
                      tabIndex={0}
                      className="cursor-pointer border-b border-slate-300/30 transition-colors hover:bg-[#e8f0fd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 last:border-b-0"
                    >
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-3 font-semibold text-slate-700 sm:px-4"
                        title={task.name}
                      >
                        {task.name}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-slate-600 sm:px-4"
                        title={task.flow_name ?? ""}
                      >
                        {task.flow_name ?? "—"}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-slate-600 sm:px-4"
                        title={task.id}
                      >
                        {task.id}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-slate-600 sm:px-4"
                        title={startTime}
                      >
                        {startTime}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 text-xs text-slate-600 sm:px-4"
                        title={duration}
                      >
                        {duration}
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <TaskStatusBadge status={status} />
                      </TableCell>
                      <TableCell className="px-2 py-2 text-xs text-slate-600 sm:px-4">
                        {Math.max(task.run_count - 1, 0)}
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={headings.length}
                    className="h-40 text-center text-sm text-slate-500"
                  >
                    No task runs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Showing {filteredTaskRuns.length} task runs
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={offset === 0 || isLoading}
            onClick={() => {
              setError(null);
              setIsLoading(true);
              setOffset((currentOffset) =>
                Math.max(0, currentOffset - PAGE_SIZE),
              );
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Newer
          </button>
          <button
            type="button"
            disabled={!hasMore || isLoading}
            onClick={() => {
              setError(null);
              setIsLoading(true);
              setOffset((currentOffset) => currentOffset + PAGE_SIZE);
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Older
          </button>
        </div>
      </div>
    </div>
  );
}

export default TaskRuns;
