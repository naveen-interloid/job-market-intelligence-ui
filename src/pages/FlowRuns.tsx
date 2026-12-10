import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, RotateCcw } from "lucide-react";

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
import { statusStyles } from "../styles/StatusStyle";
import { getPrefectFlowRuns } from "../services/prefect";
import type { PrefectFlowRun } from "../types/prefect";

type TimeRange = "24h" | "7d" | "30d";
const PAGE_SIZE = 100;
const statuses = ["Running", "Scheduled", "Completed", "Failed"] as const;
type FlowRunStatus = (typeof statuses)[number];

const rangeInMilliseconds: Record<TimeRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function getFlowRunStatus(run: PrefectFlowRun): FlowRunStatus | string {
  switch (run.state_type?.toUpperCase()) {
    case "RUNNING":
      return "Running";
    case "SCHEDULED":
      return "Scheduled";
    case "COMPLETED":
      return "Completed";
    case "FAILED":
    case "CRASHED":
    case "CANCELLED":
      return "Failed";
    default:
      return run.state_name ?? "Unknown";
  }
}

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
  if (seconds < 60) return `${Math.round(seconds)}s`;

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.round(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
}

function FlowRunStatusBadge({ status }: { status: string }) {
  const style =
    status in statusStyles
      ? statusStyles[status as FlowRunStatus]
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

function FlowRuns() {
  const navigate = useNavigate();
  const [flowRuns, setFlowRuns] = useState<PrefectFlowRun[]>([]);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [deploymentFilter, setDeploymentFilter] = useState("All");
  const [timeRange, setTimeRange] = useState<TimeRange>("24h");

  useEffect(() => {
    let active = true;

    getPrefectFlowRuns(offset, PAGE_SIZE)
      .then(({ flowRuns: records, hasMore: moreAvailable }) => {
        if (!active) return;
        setFlowRuns(records);
        setHasMore(moreAvailable);
        setLoadedAt(Date.now());
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load flow runs.",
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
      flowRuns
        .map((run) => run.flow_name)
        .filter((name): name is string => name !== null),
    ),
  ];
  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "All" ||
    deploymentFilter !== "All" ||
    timeRange !== "24h";

  const filteredFlowRuns = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const earliestTimestamp =
      (loadedAt ?? 0) - rangeInMilliseconds[timeRange];

    return flowRuns.filter((run) => {
      const flowName = run.flow_name ?? "";
      const runStatus = getFlowRunStatus(run);
      const runId = run.id.toLowerCase();
      const matchesSearch =
        !normalizedSearch ||
        flowName.toLowerCase().includes(normalizedSearch) ||
        runId.includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "All" || runStatus === statusFilter;
      const matchesDeployment =
        deploymentFilter === "All" || flowName === deploymentFilter;
      const runDate = new Date(
        run.start_time ?? run.expected_start_time ?? run.created ?? "",
      ).getTime();
      const matchesTimeRange =
        Number.isFinite(runDate) && runDate >= earliestTimestamp;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDeployment &&
        matchesTimeRange
      );
    });
  }, [deploymentFilter, flowRuns, loadedAt, search, statusFilter, timeRange]);

  const openFlowRun = (runId: string) => {
    navigate(`/flow-runs/${encodeURIComponent(runId)}`);
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="shrink-0 px-2 py-2">
        <h2 className="text-2xl font-semibold text-slate-900">Flow Runs</h2>
        <p className="mt-1 text-sm text-slate-500">
          Review recent flow executions, their duration, and current status.
        </p>
      </div>

      <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search flows or run IDs..."
          aria-label="Search flows or run IDs"
          className="h-10 w-full min-w-0 rounded-xl border border-slate-200 bg-white/80 px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-64"
        />

        <Select
          value={statusFilter}
          onValueChange={(value) => {
            if (
              value !== null &&
              (value === "All" || statuses.some((status) => status === value))
            ) {
              setStatusFilter(value);
            }
          }}
        >
          <SelectTrigger
            aria-label="Filter by status"
            className="h-10 w-full rounded-xl border-slate-200 bg-white/80 px-3 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-44 [&_svg]:ml-1"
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
              All statuses
            </SelectItem>
            {statuses.map((status) => (
              <SelectItem key={status} value={status} className="rounded-xl">
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={deploymentFilter}
          onValueChange={(value) => {
            if (value) setDeploymentFilter(value);
          }}
        >
          <SelectTrigger
            aria-label="Filter by deployment"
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
              All deployments
            </SelectItem>
            {flowNames.map((flowName) => (
              <SelectItem
                key={flowName}
                value={flowName}
                className="rounded-xl"
              >
                {flowName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={timeRange}
          onValueChange={(value) => {
            if (value === "24h" || value === "7d" || value === "30d") {
              setTimeRange(value);
            }
          }}
        >
          <SelectTrigger
            aria-label="Filter by time range"
            className="h-10 w-full rounded-xl border-slate-200 bg-white/80 px-3 pr-3 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:w-48 [&_svg]:ml-1"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            side="bottom"
            alignItemWithTrigger={false}
            collisionAvoidance={{ side: "none" }}
            className="rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
          >
            <SelectItem value="24h" className="rounded-xl">
              Last 24 hours
            </SelectItem>
            <SelectItem value="7d" className="rounded-xl">
              Last 7 days
            </SelectItem>
            <SelectItem value="30d" className="rounded-xl">
              Last 30 days
            </SelectItem>
          </SelectContent>
        </Select>

        <button
          type="button"
          disabled={!hasActiveFilters}
          onClick={() => {
            setSearch("");
            setStatusFilter("All");
            setDeploymentFilter("All");
            setTimeRange("24h");
          }}
          className={`inline-flex h-9 w-full items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-100 sm:w-auto ${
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

      <section className="[&>div>div]:overflow-x-clip max-md:[&>div>div]:overflow-x-visible h-[600px] max-md:h-[calc(100dvh-420px)] max-md:min-h-[220px] w-full shrink-0 overflow-hidden rounded-2xl border border-white/80 bg-white/50 shadow-[0_8px_24px_rgba(30,64,110,0.08)] backdrop-blur-xl">
        <div className="h-full overflow-y-auto overflow-x-hidden max-md:overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Table className="w-full table-fixed max-md:min-w-[760px]">
            <TableHeader>
              <TableRow className="h-10 hover:bg-transparent">
                {[
                  "Flow Name",
                  "Run ID",
                  "Start Time",
                  "Duration",
                  "Status",
                  "Inspect",
                ].map((heading) => (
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
                    colSpan={6}
                    className="h-40 text-center text-sm text-slate-500"
                    role="status"
                  >
                    Loading flow runs…
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-40 text-center text-sm text-red-600"
                    role="alert"
                  >
                    {error}
                  </TableCell>
                </TableRow>
              ) : filteredFlowRuns.length > 0 ? (
                filteredFlowRuns.map((run) => {
                  const flowName = run.flow_name ?? "Unknown flow";
                  const runStatus = getFlowRunStatus(run);
                  const startTime = formatTimestamp(
                    run.start_time ?? run.expected_start_time ?? run.created,
                  );
                  const duration = formatDuration(run.total_run_time);

                  return (
                    <TableRow
                      key={run.id}
                      onClick={() => openFlowRun(run.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openFlowRun(run.id);
                        }
                      }}
                      tabIndex={0}
                      className="cursor-pointer border-b border-slate-300/30 transition-colors hover:bg-[#e8f0fd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 last:border-b-0"
                    >
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-3 font-semibold text-slate-700 sm:px-4"
                        title={flowName}
                      >
                        {flowName}
                      </TableCell>
                      <TableCell
                        className="max-w-0 truncate whitespace-nowrap px-2 py-2 font-mono text-xs text-slate-600 sm:px-4"
                        title={run.id}
                      >
                        {run.id}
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
                        <FlowRunStatusBadge status={runStatus} />
                      </TableCell>
                      <TableCell className="px-2 py-2 sm:px-4">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openFlowRun(run.id);
                          }}
                          aria-label={`Inspect ${flowName} run ${run.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                        >
                          <Eye size={14} aria-hidden="true" />
                          Inspect
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-40 text-center text-sm text-slate-500"
                  >
                    No flow runs found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Showing {filteredFlowRuns.length} of {flowRuns.length} flow runs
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

export default FlowRuns;
